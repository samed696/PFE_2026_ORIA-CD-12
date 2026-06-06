import { ScrollView, Pressable, Text } from "react-native";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface ChipGroupProps {
  values: string[];
  selected: string;
  onSelect: (value: string) => void;
  theme: Theme;
}

export default function ChipGroup({ values, selected, onSelect, theme }: ChipGroupProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipWrap}>
      {values.map((value) => {
        const active = selected === value;
        return (
          <Pressable
            key={value}
            onPress={() => onSelect(value)}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: active ? theme.primary : theme.surfaceSoft,
                borderColor: active ? theme.primary : theme.border,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: active ? "#fff" : theme.text },
              ]}
            >
              {value}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
