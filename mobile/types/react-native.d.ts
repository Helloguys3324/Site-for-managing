import { TextStyle as RNTextStyle, ViewStyle as RNViewStyle, ImageStyle as RNImageStyle } from 'react-native';

declare module 'react-native' {
  export interface TextStyle extends RNTextStyle {
    outlineStyle?: "none" | "solid" | "dotted" | "dashed" | string;
  }
  export interface ViewStyle extends RNViewStyle {
    backdropFilter?: string;
  }
}
