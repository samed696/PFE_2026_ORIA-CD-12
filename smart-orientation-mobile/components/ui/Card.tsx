import React from "react";
import { View } from "react-native";
import { Theme } from "../../types";
import { shadowStyle } from "../../utils/theme";
import { styles } from "../../utils/styles";

interface CardProps {
  theme: Theme;
  children: React.ReactNode;
  fill?: boolean;
}

export default function Card({ theme, children, fill }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        fill && styles.fillCard,
        shadowStyle(theme),
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      {children}
    </View>
  );
}
