import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/tokens';

const MASCOT_IMAGE = require('../assets/icon.png');

export function Mascot({ size = 80 }: { size?: number }) {
  const radius = Math.round(size * 0.28);

  return (
    <View
      style={[
        styles.mascotWrap,
        {
          width: size,
          height: size,
          borderRadius: radius,
        },
      ]}
    >
      <Image
        source={MASCOT_IMAGE}
        style={{
          width: size - 4,
          height: size - 4,
          borderRadius: Math.max(4, radius - 2),
        }}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export function PageHeading({
  title,
  subtitle,
  action,
  eyebrow = 'LAYLAY / MOBILE',
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  eyebrow?: string;
}) {
  return (
    <View style={styles.heading}>
      <View style={styles.headingText}>
        {!!eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        )}
      </View>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  mascotWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    overflow: 'hidden',
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 14,
    paddingBottom: 6,
  },
  headingText: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  subtitle: {
    color: colors.dim,
    fontSize: 13,
    lineHeight: 18,
  },
  action: {
    flexShrink: 0,
  },
});
