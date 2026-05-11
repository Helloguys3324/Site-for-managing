import 'react-native';

declare module 'react-native' {
    interface TextStyle {
        outlineStyle?: string;
    }
    interface ViewStyle {
        backdropFilter?: string;
    }
}
