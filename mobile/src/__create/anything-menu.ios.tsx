import React from "react";
import { View, StyleSheet } from "react-native";
// @ts-ignore
import LauncherMenuContainer from "@anythingai/app/screens/launcher-menu";
const isExpoGo = (globalThis as any).expo?.modules?.ExpoGo;

export default () => {
  if (isExpoGo) {
    return null;
  }
  return (
    <View style={{ ...StyleSheet.absoluteFillObject, zIndex: 9999 }} pointerEvents="box-none">
      <LauncherMenuContainer />
    </View>

  )
}
