
import { View, StyleSheet } from 'react-native';
import Svg, {
  Defs,
  RadialGradient,
  LinearGradient,
  Stop,
  Circle,
  Rect,
  Line,
} from 'react-native-svg';

import { colors } from '@/theme/tokens';

export function Sunrise() {
  return (
    <View style={styles.container}>
      <Svg width="100%" height="260" viewBox="0 0 360 260">
        <Defs>
          <RadialGradient id="glow">
            <Stop offset="0%" stopColor={colors.ember} stopOpacity="0.38" />
            <Stop offset="100%" stopColor={colors.ember} stopOpacity="0" />
          </RadialGradient>

          <LinearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.text} />
            <Stop offset="100%" stopColor={colors.ember} />
          </LinearGradient>
        </Defs>

        <Circle cx="180" cy="190" r="145" fill="url(#glow)" />
        <Circle cx="180" cy="190" r="67" fill="url(#sun)" />

        <Rect x="0" y="190" width="360" height="70" fill={colors.bg} />
        <Line
          x1="0"
          y1="190"
          x2="360"
          y2="190"
          stroke={colors.ember}
          strokeWidth="1"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

