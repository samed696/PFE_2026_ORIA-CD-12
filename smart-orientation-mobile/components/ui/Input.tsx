import React, { useRef } from "react";
import { Pressable, TextInput, TextInputProps, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface InputProps extends TextInputProps {
  theme: Theme;
  compact?: boolean;
  leftIcon?: keyof typeof Ionicons.glyphMap;
}

export default function Input({ theme, compact, style, leftIcon, ...props }: InputProps) {
  const inputRef = useRef<TextInput>(null);
  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      style={[
        styles.input,
        compact && styles.inputCompact,
        {
          color: theme.text,
          backgroundColor: theme.surfaceSoft,
          borderColor: theme.border,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
        },
        style,
      ]}
    >
      {leftIcon && <Ionicons name={leftIcon} size={18} color={theme.muted} />}
      <TextInput
        ref={inputRef}
        {...props}
        placeholderTextColor={theme.muted}
        style={[styles.inputInner, { color: theme.text, flex: 1 }]}
      />
    </Pressable>
  );
}
