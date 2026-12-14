import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

type Props = {
  duration: number; // seconds
  delay: number; // seconds
  distance: number; // px to fall
  paused: boolean;
  onEnd: () => void; // reached the bottom
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

// Mobile equivalent of the web "word-rain-fall" CSS animation.
// It animates `top` with the JS driver (not a native transform) on purpose: the touch
// area of a natively animated view can stay at its starting position, so the bubbles
// would look like they fall but could not be tapped.
export function FallingBubble({ duration, delay, distance, paused, onEnd, style, children }: Props) {
  const [top] = useState(() => new Animated.Value(0));
  const onEndRef = useRef(onEnd);

  // Always call the latest onEnd (the animation outlives the render that started it).
  useEffect(() => {
    onEndRef.current = onEnd;
  });

  useEffect(() => {
    const animation = Animated.timing(top, {
      toValue: distance,
      duration: duration * 1000,
      delay: delay * 1000,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished) onEndRef.current();
    });
    return () => animation.stop();
  }, [top, distance, duration, delay]);

  useEffect(() => {
    if (paused) top.stopAnimation();
  }, [paused, top]);

  return <Animated.View style={[style, { top }]}>{children}</Animated.View>;
}
