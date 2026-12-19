import { theme as antdTheme, type ThemeConfig } from 'antd';
import type { ThemeMode } from './app/ThemeModeProvider';

export function buildTheme(mode: ThemeMode): ThemeConfig {
  return {
    algorithm: mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: '#1677ff',
      borderRadius: 10,
      fontFamily:
        "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
    },
    components: {
      Layout: {
        headerBg: mode === 'dark' ? '#141414' : '#ffffff',
        siderBg: mode === 'dark' ? '#141414' : '#ffffff',
      },
      Menu: {
        itemBorderRadius: 8,
      },
      Card: {
        borderRadiusLG: 14,
      },
      Table: {
        headerBg: mode === 'dark' ? '#1f1f1f' : '#fafafa',
      },
    },
  };
}
