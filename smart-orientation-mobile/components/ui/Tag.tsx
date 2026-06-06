import { View, Text } from "react-native";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface TagProps {
  theme: Theme;
  text: string;
  color?: string;
}

export default function Tag({ theme, text, color }: TagProps) {
  return (
    <View
      style={[
        styles.tag,
        { backgroundColor: color ? `${color}20` : theme.primarySoft },
      ]}
    >
      <Text
        style={[
          styles.tagText,
          { color: color ?? theme.primary },
        ]}
      >
        {text}
      </Text>
    </View>
  );
}
