import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { theme } from '../theme/theme';

export default function QuestionOption({ letter, text, disabled, removed, status, onPress }) {
  const motion = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    motion.stopAnimation();
    motion.setValue(1);
    if (status === 'correct') {
      Animated.sequence([
        Animated.timing(motion, { toValue: 1.035, duration: 130, useNativeDriver: true }),
        Animated.spring(motion, { toValue: 1, speed: 18, bounciness: 5, useNativeDriver: true }),
      ]).start();
    } else if (status === 'wrong') {
      Animated.sequence([
        Animated.timing(motion, { toValue: -7, duration: 45, useNativeDriver: true }),
        Animated.timing(motion, { toValue: 7, duration: 55, useNativeDriver: true }),
        Animated.timing(motion, { toValue: -4, duration: 45, useNativeDriver: true }),
        Animated.timing(motion, { toValue: 0, duration: 45, useNativeDriver: true }),
      ]).start();
    }
    return () => motion.stopAnimation();
  }, [motion, status]);

  return (
    <Animated.View style={{ transform: status === 'wrong' ? [{ translateX: motion }] : [{ scale: motion }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Đáp án ${letter}: ${text}`}
        accessibilityState={{ disabled: disabled || removed, selected: Boolean(status) }}
        disabled={disabled || removed}
        onPress={onPress}
        style={({ pressed }) => [
          styles.option, pressed && styles.pressed, removed && styles.removed,
          disabled && styles.disabled, status === 'correct' && styles.correct,
          status === 'wrong' && styles.wrong,
        ]}
      >
        <Text style={[styles.letter, status === 'correct' && styles.correctText, status === 'wrong' && styles.wrongText]}>{letter}</Text>
        <Text style={[styles.text, status === 'correct' && styles.correctText, status === 'wrong' && styles.wrongText]}>{text}</Text>
        {status === 'correct' ? <Text style={[styles.statusMark, styles.correctText]}>✓</Text> : status === 'wrong' ? <Text style={[styles.statusMark, styles.wrongText]}>×</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface, paddingHorizontal: theme.spacing.base },
  pressed: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primarySoft },
  removed: { opacity: 0.35 },
  disabled: { opacity: 0.6 },
  correct: { borderColor: '#2C8B5C', backgroundColor: '#E1F4E8', opacity: 1 },
  wrong: { borderColor: '#C84B4B', backgroundColor: '#FCE9E7', opacity: 1 },
  letter: { width: 32, color: theme.colors.primary, fontSize: 16, fontWeight: '700' },
  text: { flex: 1, color: theme.colors.body, fontSize: 16, lineHeight: 24 },
  correctText: { color: '#176B45' },
  wrongText: { color: '#A52F2F' },
  statusMark: { fontSize: 20, fontWeight: '800', marginLeft: 8 },
});
