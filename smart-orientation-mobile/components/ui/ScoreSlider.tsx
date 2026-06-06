import { View, Text, Pressable } from "react-native";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface ScoreSliderProps {
  theme: Theme;
  value: number;
  onChange: (value: number) => void;
}

export default function ScoreSlider({ theme, value, onChange }: ScoreSliderProps) {
  return (
    <View>
      <View style={styles.scoreLabels}>
        {[1, 2, 3, 4, 5].map((score) => (
          <Text
            key={score}
            style={[
              styles.scoreLabelText,
              { color: value >= score ? theme.primary : theme.muted },
            ]}
          >
            {score}
          </Text>
        ))}
      </View>
      <View style={styles.scoreChoices}>
        {[1, 2, 3, 4, 5].map((score) => {
          const active = value >= score;
          return (
            <Pressable
              key={score}
              onPress={() => onChange(score)}
              style={({ pressed }) => [
                styles.scoreDot,
                {
                  backgroundColor: active ? theme.primary : theme.surface,
                  borderColor: active ? theme.primary : theme.border,
                  transform: [{ scale: pressed ? 0.9 : 1 }],
                },
              ]}
            >
              <Text
                style={[
                  styles.scoreText,
                  { color: active ? "#fff" : theme.muted },
                ]}
              >
                {score}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
        <Text style={[styles.mutedText, { color: theme.muted, fontSize: 10 }]}>Pas du tout</Text>
        <Text style={[styles.mutedText, { color: theme.muted, fontSize: 10 }]}>Totalement</Text>
      </View>
    </View>
  );
}
