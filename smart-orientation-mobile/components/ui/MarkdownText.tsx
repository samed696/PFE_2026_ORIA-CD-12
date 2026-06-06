import { View, Text } from "react-native";
import { styles } from "../../utils/styles";

interface MarkdownTextProps {
  text: string;
  color: string;
  mutedColor: string;
}

export default function MarkdownText({ text, color, mutedColor }: MarkdownTextProps) {
  return (
    <View>
      {String(text || "")
        .split("\n")
        .map((line, lineIndex) => {
          const bullet = line.trim().startsWith("-") || line.trim().startsWith("*");
          const clean = bullet ? line.trim().slice(1).trim() : line;
          const isHeader =
            line.trim().startsWith("##") || line.trim().startsWith("**") && line.trim().endsWith("**");
          return (
            <Text
              key={lineIndex}
              style={[
                styles.markdownLine,
                { color },
                isHeader && { fontWeight: "900", fontSize: 15, marginTop: 4 },
              ]}
            >
              {bullet && <Text style={{ color: mutedColor }}>{"\u2022"} </Text>}
              {clean.split(/(\*\*.*?\*\*)/g).map((part, index) =>
                part.startsWith("**") && part.endsWith("**") ? (
                  <Text key={index} style={styles.boldText}>
                    {part.slice(2, -2)}
                  </Text>
                ) : (
                  <Text key={index}>{part}</Text>
                )
              )}
            </Text>
          );
        })}
    </View>
  );
}
