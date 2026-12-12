/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { SidebarItemType } from '@viteplus/versions';

/**
 * Imports
 */

import { defineVersionedConfig } from '@viteplus/versions';

/**
 * The untitled first group of the sidebar.
 *
 * @remarks
 * VitePress draws a divider between top-level groups,
 * so keeping these two links in one group without a title sets them apart from the rest of the tree.
 */

const startGroup: SidebarItemType = {
    items: [
        { text: 'Getting Started', link: '/guide' },
        { text: 'Release Notes', link: '/release' }
    ]
};

/**
 * Doc config
 */

export default defineVersionedConfig({
    title: 'xJet-coverage',
    base: '/xJet-coverage/',
    description: 'Code coverage for xJet on any JavaScript engine',
    head: [
        [ 'link', { rel: 'icon', type: 'image/png', href: '/xJet-coverage/logo.png' }],
        [ 'meta', { name: 'theme-color', content: '#ff7e17' }],
        [ 'script', { async: '', src: 'https://www.googletagmanager.com/gtag/js?id=G-LZ4KRNH629' }],
        [
            'script', {},
            'window.dataLayer = window.dataLayer || [];function gtag(){ dataLayer.push(arguments); }gtag(\'js\', new Date());gtag(\'config\', \'G-LZ4KRNH629\');'
        ]
    ],
    versionsConfig: {
        current: 'v1.0.x',
        versionSwitcher: false
    },
    themeConfig: {
        logo: '/logo.png',

        search: {
            provider: 'local'
        },

        nav: [
            { text: 'Home', link: '/' },
            { text: 'Guide', link: '/guide' },
            { text: 'xJet', link: 'https://remotex-labs.github.io/xJet/', skipVersioning: true },
            { component: 'VersionSwitcher' }
        ],

        sidebar: [
            startGroup,
            {
                text: 'Guides',
                items: [
                    { text: 'Without xJet', link: '/standalone' },
                    { text: 'Reports and Thresholds', link: '/reports' }
                ]
            },
            {
                text: 'Reference',
                items: [
                    { text: 'How It Works', link: '/how-it-works' },
                    { text: 'API', link: '/api' }
                ]
            }
        ],

        socialLinks: [
            { icon: 'github', link: 'https://github.com/remotex-labs/xJet-coverage' },
            { icon: 'npm', link: 'https://www.npmjs.com/package/@remotex-labs/xjet-coverage' }
        ],

        docFooter: {
            prev: false,
            next: false
        },

        footer: {
            message: 'Released under the Mozilla Public License 2.0',
            copyright: `Copyright © ${ new Date().getFullYear() } @remotex-labs/xjet-coverage Contributors`
        }
    }
});
