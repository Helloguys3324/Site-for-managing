/// <reference types="jest" />

declare module "*.css" {
  const content: { [className: string]: string };
  export default content;
}

declare module '@anythingai/app/utils' {
  export const something: any;
}

declare module '@anythingai/app/screens/launcher-menu' {
  const LauncherMenu: any;
  export default LauncherMenu;
}

declare module 'react-native-web-refresh-control' {
  const RefreshControl: any;
  export default RefreshControl;
}

declare global {
  var global: typeof globalThis;
}

declare module 'react-native' {
  interface TextStyle {
    outlineStyle?: 'none' | 'solid' | 'dotted' | 'dashed';
  }
  interface ViewStyle {
    backdropFilter?: string;
  }
}

export {};
