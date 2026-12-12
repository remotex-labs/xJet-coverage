/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { CoverageOptionsInterface } from '@services/interfaces/coverage-service.interface';

/**
 * Imports
 */

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strip } from '@remotex-labs/xansi';
import { relative } from '@remotex-labs/xmap';
import { jsonReport } from '@providers/json.provider';
import { lcovReport } from '@providers/lcov.provider';
import { cloverReport } from '@providers/clover.provider';
import { CoverageService } from '@services/coverage.service';
import { teamcityReport } from '@providers/teamcity.provider';
import { DEFAULT_REPORTERS } from '@constants/coverage.constant';
import { jsonSummaryReport } from '@providers/json-summary.provider';
import { textSummaryReport } from '@providers/text-summary.provider';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

/**
 * Tests
 */

// Inside the working folder, as collected files always are, so the HTML pages land inside the report folder
const file = join(process.cwd(), 'fixtures', 'src', 'a.ts');

describe('CoverageService', () => {
    let folder: string;
    let out: string;
    let service: CoverageService;

    // A service with the given options over one collected file
    const create = (options: CoverageOptionsInterface = {}, cwd: string = process.cwd()): CoverageService => {
        service = new CoverageService({ reporters: [], directory: out, ...options }, cwd);
        service.collector.files.set(file, {
            file,
            path: relative(cwd, file),
            lines: new Map([[ 1, 1 ], [ 2, 0 ], [ 3, 0 ], [ 4, 2 ], [ 5, 0 ]]),
            functions: [{ name: 'f', line: 1, column: 1, count: 1 }, { name: 'g', line: 4, column: 1, count: 0 }],
            branches: [{ line: 2, column: 3, count: 0 }, { line: 4, column: 3, count: 3 }]
        });

        return service;
    };

    const write = (options: CoverageOptionsInterface): Array<string> => {
        const print = xJet.fn();
        create(options).write(print);

        return print.mock.calls.map(([ text ]) => strip(<string> text));
    };

    beforeEach(() => {
        folder = mkdtempSync(join(tmpdir(), 'xjet-coverage-service-'));
        out = join(folder, 'out');
        create();
    });

    afterEach(() => {
        rmSync(folder, { recursive: true, force: true });
    });

    describe('plugin', () => {
        test('should return the esbuild plugin that instruments the covered files', () => {
            expect(create().plugin().name).toBe('xjet-coverage');
        });
    });

    describe('render', () => {
        test.each`
            reporter          | produce
            ${ 'json' }         | ${ jsonReport }
            ${ 'json-summary' } | ${ jsonSummaryReport }
            ${ 'lcov' }         | ${ lcovReport }
            ${ 'lcovonly' }     | ${ lcovReport }
            ${ 'teamcity' }     | ${ teamcityReport }
            ${ 'text-summary' } | ${ textSummaryReport }
        `('should return the $reporter report as its producer writes it', ({ reporter, produce }: any) => {
            const service = create();

            expect(service.render(reporter)).toBe(produce(service.collector));
        });

        test('should return the LCOV data without its last line break for text-lcov', () => {
            const service = create();

            expect(service.render('text-lcov')).toBe(lcovReport(service.collector).trimEnd());
        });

        test('should return the XML reports', () => {
            expect(create().render('clover')).toContain('<coverage generated=');
            expect(create().render('cobertura')).toContain('<!DOCTYPE coverage SYSTEM');
        });

        test('should color the text reports unless colors is false', () => {
            const service = create();
            const colored = service.render('text')!;

            expect(colored).not.toBe(strip(colored));
            expect(service.render('text', { colors: false })).toBe(strip(colored));
            expect(service.render('text-summary', { colors: false })).toBe(strip(service.render('text-summary')!));
        });

        test('should hand the reporter options to the text table', () => {
            const full = join(process.cwd(), 'fixtures', 'full.ts');
            const service = create();
            service.collector.files.set(full, { file: full, path: 'fixtures/full.ts', lines: new Map([[ 1, 1 ]]), functions: [], branches: [] });

            expect(service.render('text', { colors: false })).toContain('full.ts');
            expect(service.render('text', { colors: false, skipFull: true })).not.toContain('full.ts');
        });

        test('should return undefined for html, which is a folder of pages, and for none', () => {
            expect(create().render('html')).toBeUndefined();
            expect(create().render('none')).toBeUndefined();
        });

        test('should write nothing to the coverage folder', () => {
            create().render('json');

            expect(existsSync(out)).toBe(false);
        });
    });

    describe('addUntested', () => {
        // A project with one file that a test loaded, one that none did, one with only types, and a spec
        const project = (): string => {
            const cwd = join(folder, 'project');
            mkdirSync(join(cwd, 'src'), { recursive: true });
            writeFileSync(join(cwd, 'src', 'used.ts'), 'export const used = 1;\n');
            writeFileSync(join(cwd, 'src', 'unused.ts'), 'export function never(a: number) {\n    return a > 0 ? a : -a;\n}\n');
            writeFileSync(join(cwd, 'src', 'types.ts'), 'export interface A { a: number }\n');
            writeFileSync(join(cwd, 'src', 'unused.spec.ts'), 'export const spec = 1;\n');

            return cwd;
        };

        test('should add every covered file that no test loaded, with all its counters at zero', () => {
            const cwd = project();
            const service = new CoverageService({ include: [ 'src/**' ], all: true, reporters: [] }, cwd);
            const used = join(cwd, 'src', 'used.ts');
            service.collector.add({ [used]: { meta: { statements: [[ 1, 1 ]], functions: [], branches: [] }, statements: [ 3 ], functions: [], branches: [] } });
            service.addUntested();
            const unused = service.collector.files.get(join(cwd, 'src', 'unused.ts'))!;

            expect([ ...service.collector.files.keys() ].sort()).toEqual([ join(cwd, 'src', 'unused.ts'), used ]);
            expect(service.collector.files.get(used)!.lines.get(1)).toBe(3);
            expect(service.collector.metrics(unused)).toEqual({
                lines: { covered: 0, total: 1 },
                statements: { covered: 0, total: 1 },
                functions: { covered: 0, total: 1 },
                branches: { covered: 0, total: 2 }
            });
        });

        test('should do nothing without all', () => {
            const service = new CoverageService({ include: [ 'src/**' ], reporters: [] }, project());
            service.addUntested();

            expect(service.collector.files.size).toBe(0);
        });

        test('should list the untested files in the reports of write and render', () => {
            const cwd = project();
            const service = new CoverageService({ include: [ 'src/**' ], all: true, reporters: [ 'text' ] }, cwd);
            const printed: Array<string> = [];
            service.write(text => printed.push(text));

            expect(strip(printed[0])).toContain('unused.ts');
            expect(new CoverageService({ include: [ 'src/**' ], all: true }, cwd).render('json-summary')).toContain(join(cwd, 'src', 'unused.ts'));
        });

        test('should count the untested files in the thresholds', () => {
            const service = new CoverageService({ include: [ 'src/**' ], all: true, reporters: [], thresholds: { lines: 1 } }, project());

            expect(service.write(() => undefined)).toEqual([ 'Coverage: "global" coverage threshold for lines (1%) not met: 0%' ]);
        });
    });

    describe('write', () => {
        describe('the printed reporters', () => {
            test('should print each one between blank lines, in the given order', () => {
                const printed = write({ reporters: [ 'text', 'text-summary', 'text-lcov', 'teamcity' ] });

                expect(printed).toHaveLength(4);
                expect(printed.every(text => text.startsWith('\n') && text.endsWith('\n'))).toBe(true);
                expect(printed[0]).toContain('File ');
                expect(printed[0]).toContain('All files');
                expect(printed[1]).toContain('Coverage summary');
                expect(printed[2]).toBe(`\n${ lcovReport(service.collector).trimEnd() }\n`);
                expect(printed[3]).toBe(`\n${ teamcityReport(service.collector) }\n`);
            });

            test('should hand its options to the text reporter', () => {
                const full = join(process.cwd(), 'fixtures', 'full.ts');
                const print = (options: CoverageOptionsInterface): string => {
                    const texts: Array<string> = [];
                    create(options).collector.files.set(full, { file: full, path: 'fixtures/full.ts', lines: new Map([[ 1, 1 ]]), functions: [], branches: [] });
                    service.write(text => texts.push(strip(text)));

                    return texts[0];
                };

                const all = print({ reporters: [ 'text' ] });
                const skipped = print({ reporters: [[ 'text', { skipFull: true, maxCols: 1 }]] });

                expect(all).toContain('full.ts');
                expect(skipped).not.toContain('full.ts');
                expect(skipped).toContain('a.ts');
                expect(skipped.split('\n')[2].trimEnd().endsWith('| Uncovered Line #s')).toBe(true);
            });

            test('should write a printed report to the file its options name instead of printing it', () => {
                const printed = write({ reporters: [[ 'teamcity', { file: 'teamcity.txt' }], [ 'text-lcov', { file: 'nested/lcov.txt' }]] });

                expect(printed).toEqual([]);
                expect(readFileSync(join(out, 'teamcity.txt'), 'utf8')).toBe(`${ teamcityReport(service.collector) }\n`);
                expect(readFileSync(join(out, 'nested', 'lcov.txt'), 'utf8')).toBe(`${ lcovReport(service.collector).trimEnd() }\n`);
            });

            test('should not create the folder for printed reports alone', () => {
                write({ reporters: [ 'text', 'text-summary' ] });

                expect(existsSync(out)).toBe(false);
            });
        });

        describe('the file reporters', () => {
            test('should write each one under the file name that Jest gives it', () => {
                const printed = write({ reporters: [ 'json', 'json-summary', 'lcovonly', 'clover', 'cobertura' ] });

                expect(printed).toEqual([]);
                expect(readdirSync(out).sort()).toEqual([ 'clover.xml', 'cobertura-coverage.xml', 'coverage-final.json', 'coverage-summary.json', 'lcov.info' ]);
                expect(readFileSync(join(out, 'lcov.info'), 'utf8')).toBe(lcovReport(service.collector));
                expect(readFileSync(join(out, 'coverage-summary.json'), 'utf8')).toBe(jsonSummaryReport(service.collector));
                expect(readFileSync(join(out, 'clover.xml'), 'utf8')).toContain('<coverage generated=');
                expect(readFileSync(join(out, 'cobertura-coverage.xml'), 'utf8')).toContain('<!DOCTYPE coverage SYSTEM');
                expect(Object.keys(JSON.parse(readFileSync(join(out, 'coverage-final.json'), 'utf8')))).toEqual([ file ]);
                expect(cloverReport(service.collector)).toContain('<project');
            });

            test('should write a file reporter to the file its options name', () => {
                write({ reporters: [[ 'json', { file: 'coverage.json' }], [ 'cobertura', { file: 'reports/cobertura.xml' }]] });

                expect(readdirSync(out).sort()).toEqual([ 'coverage.json', 'reports' ]);
                expect(existsSync(join(out, 'reports', 'cobertura.xml'))).toBe(true);
            });

            test('should write lcov.info and an HTML report in lcov-report for lcov', () => {
                write({ reporters: [ 'lcov' ] });

                expect(readdirSync(out).sort()).toEqual([ 'lcov-report', 'lcov.info' ]);
                expect(existsSync(join(out, 'lcov-report', 'index.html'))).toBe(true);
                expect(existsSync(join(out, 'lcov-report', 'fixtures', 'src', 'a.ts.html'))).toBe(true);
            });

            test('should write the HTML report of lcov to the subdir its options name', () => {
                write({ reporters: [[ 'lcov', { subdir: 'html' }]] });

                expect(readdirSync(out).sort()).toEqual([ 'html', 'lcov.info' ]);
                expect(existsSync(join(out, 'html', 'index.html'))).toBe(true);
            });

            test('should write the html report into the coverage folder', () => {
                write({ reporters: [ 'html' ] });

                expect(readdirSync(out).sort()).toEqual([ 'fixtures', 'index.html' ]);
                expect(readFileSync(join(out, 'index.html'), 'utf8')).toContain('<a href="fixtures/src/a.ts.html">a.ts</a>');
            });

            test('should write the html report to the subdir its options name', () => {
                write({ reporters: [[ 'html', { subdir: 'site' }]] });

                expect(readdirSync(out)).toEqual([ 'site' ]);
                expect(existsSync(join(out, 'site', 'index.html'))).toBe(true);
            });

            test('should leave out the empty files of the html report with skipEmpty', () => {
                const empty = join(process.cwd(), 'fixtures', 'empty.ts');
                const entry = { file: empty, path: 'fixtures/empty.ts', lines: new Map(), functions: [], branches: [] };
                create({ reporters: [[ 'html', { skipEmpty: true }]] }).collector.files.set(empty, entry);
                service.write(() => undefined);

                expect(existsSync(join(out, 'fixtures', 'empty.ts.html'))).toBe(false);
                expect(existsSync(join(out, 'fixtures', 'src', 'a.ts.html'))).toBe(true);
            });

            test('should write and print nothing for none', () => {
                expect(write({ reporters: [ 'none' ] })).toEqual([]);
                expect(existsSync(out)).toBe(false);
            });

            test('should write the default reporters of Jest', () => {
                const printed = write({ reporters: DEFAULT_REPORTERS });

                expect(readdirSync(out).sort()).toEqual([ 'clover.xml', 'coverage-final.json', 'lcov-report', 'lcov.info' ]);
                expect(printed).toHaveLength(1);
                expect(printed[0]).toContain('All files');
            });

            test('should resolve the coverage folder against the working folder', () => {
                create({ reporters: [ 'json' ], directory: 'relative-out' }, folder).write(() => undefined);

                expect(existsSync(join(folder, 'relative-out', 'coverage-final.json'))).toBe(true);
            });
        });

        describe('the thresholds', () => {
            test('should return a message for every threshold that is not met', () => {
                create({ thresholds: { lines: 50, functions: 50, branches: 60 } });

                expect(service.write(() => undefined)).toEqual([
                    'Coverage: "global" coverage threshold for branches (60%) not met: 50%',
                    'Coverage: "global" coverage threshold for lines (50%) not met: 40%'
                ]);
            });

            test('should check the thresholds of Jest\'s form with path keys', () => {
                create({ thresholds: { global: { lines: 10 }, './fixtures/src/': { lines: -2 }, './missing/': { lines: 0 } } });

                expect(service.write(() => undefined)).toEqual([
                    'Coverage: Uncovered count for lines (3) exceeds "./fixtures/src/" threshold (2)',
                    'Coverage: Coverage data for ./missing/ was not found.'
                ]);
            });

            test('should return nothing when every threshold is met', () => {
                create({ thresholds: { lines: 40, statements: 40 } });

                expect(service.write(() => undefined)).toEqual([]);
            });

            test('should return nothing without thresholds', () => {
                expect(service.write(() => undefined)).toEqual([]);
            });
        });
    });
});
