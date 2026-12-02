import {navLayoutContext} from '@servicenow/aiux/aiux-components-nav';
import {i18n} from '@servicenow/aiux/aiux-services';
import {AppTheme} from './theme.js';

export default {
  appTheme: AppTheme,
  applicationLayout: 'aiux-nav-layout',

  setup(ctx) {
    const items = [
      {
        icon: 'home',
        title: i18n.getMessage('Home'),
        action: {type: 'navigate', path: '/home'},
        activePath: '/home'
      }
    ];

    const activeRoute = ctx.app?.routes?.find(r => r.active);
    const itemsWithActive = items.map(item => ({
      ...item,
      ...(item.action?.path === activeRoute?.route && {active: true})
    }));

    const current = navLayoutContext.get();
    navLayoutContext.set({
      ...current,
      appTitle: i18n.getMessage('Campus 360'),
      // App-only sidebar: a single Home item that opens this app's /home.
      // unifiedExperience:false drops the shared platform sections (platform
      // Home → /aiux/ui/home, Browse, "Your work" workspaces); menus and
      // collabChat turn off the Navigate to/Favorites/History trays and
      // Discussions. The Help panel stays enabled.
      features: {
        unifiedExperience: false,
        menus: false,
        collabChat: false,
        helpPanel: true
      },
      items: itemsWithActive,
      defaultLogoFull: 'servicenow',
      defaultLogoIcon: 'servicenow'
    });
  },

  teardown() {}
};
