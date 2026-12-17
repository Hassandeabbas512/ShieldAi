import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../src/theme/colors';
import {
  analyzeText,
  analyzeUrl,
  analyzeImage,
  analyzeAudio,
  ApiError,
} from '../src/services/apiService';
import { AnalysisResult } from '../src/mocks/analysisResult';
import { setLastAnalysis } from '../src/services/lastAnalysis';

const scanSteps = [
  { text: 'Extracting content...', icon: '📄' },
  { text: 'Analyzing NLP indicators...', icon: '🧠' },
  { text: 'Detecting manipulation patterns...', icon: '🔍' },
  { text: 'Evaluating threat vectors...', icon: '⚡' },
  { text: 'Cross-referencing threat database...', icon: '🗄️' },
  { text: 'Generating threat report...', icon: '📊' },
];

export default function ScanningScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    inputType?: string;
    textInput?: string;
    urlInput?: string;
    imageUri?: string;
    imageMime?: string;
    imageFilename?: string;
    audioUri?: string;
  }>();

  const [currentStep, setCurrentStep] = useState(0);

  // Animations
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringPulse1 = useRef(new Animated.Value(0.3)).current;
  const ringPulse2 = useRef(new Animated.Value(0.3)).current;
  const ringPulse3 = useRef(new Animated.Value(0.3)).current;
  const ringScale1 = useRef(new Animated.Value(1)).current;
  const ringScale2 = useRef(new Animated.Value(1)).current;
  const ringScale3 = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // -----------------------------------------------------------------------
    // 1. Start visual animations
    // -----------------------------------------------------------------------
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    const createRingPulse = (
      opacityAnim: Animated.Value,
      scaleAnim: Animated.Value,
      delay: number,
    ) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(opacityAnim, {
              toValue: 0,
              duration: 1800,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
              toValue: 2.5,
              duration: 1800,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(opacityAnim, {
              toValue: 0.3,
              duration: 0,
              useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
              toValue: 1,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
        ])
      );
    };

    createRingPulse(ringPulse1, ringScale1, 0).start();
    createRingPulse(ringPulse2, ringScale2, 600).start();
    createRingPulse(ringPulse3, ringScale3, 1200).start();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 3000,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false,
    }).start();

    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < scanSteps.length - 1) return prev + 1;
        return prev;
      });
    }, 500);

    // -----------------------------------------------------------------------
    // 2. Fire the real API call in parallel with the animation.
    //    We enforce a minimum display time of 3200ms for good UX.
    // -----------------------------------------------------------------------
    const inputType = params.inputType ?? 'text';

    const callApi = async (): Promise<AnalysisResult> => {
      switch (inputType) {
        case 'text':
          return analyzeText(params.textInput ?? '');

        case 'url':
          return analyzeUrl(params.urlInput ?? '');

        case 'screenshot':
        case 'image':
          return analyzeImage(
            params.imageUri ?? '',
            params.imageMime || 'image/jpeg',
            params.imageFilename || 'upload.jpg',
          );

        case 'audio':
          return analyzeAudio(
            params.audioUri ?? '',
            'audio/mp4',
            'recording.m4a',
          );

        default:
          return analyzeText(params.textInput ?? '');
      }
    };

    const MIN_DISPLAY_MS = 3200;

    Promise.all([
      callApi(),
      new Promise<void>((resolve) => setTimeout(resolve, MIN_DISPLAY_MS)),
    ])
      .then(([result]) => {
        clearInterval(stepInterval);
        setLastAnalysis({
          result,
          content: params.textInput || params.urlInput || '',
          inputType,
          at: Date.now(),
        });
        router.replace({
          pathname: '/result',
          params: { resultJson: JSON.stringify(result) },
        });
      })
      .catch((err: unknown) => {
        clearInterval(stepInterval);

        let message = 'Something went wrong. Please try again.';
        if (err instanceof ApiError) {
          message = err.message;
        } else if (err instanceof Error) {
          message = err.message;
        }

        Alert.alert('Analysis Failed', message, [
          {
            text: 'Go Back',
            onPress: () => router.back(),
          },
        ]);
      });

    return () => {
      clearInterval(stepInterval);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* Radar Rings */}
      <View style={styles.radarContainer}>
        <Animated.View
          style={[
            styles.ring,
            styles.ring3,
            { opacity: ringPulse3, transform: [{ scale: ringScale3 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.ring,
            styles.ring2,
            { opacity: ringPulse2, transform: [{ scale: ringScale2 }] },
          ]}
        />
        <Animated.View
          style={[
            styles.ring,
            styles.ring1,
            { opacity: ringPulse1, transform: [{ scale: ringScale1 }] },
          ]}
        />

        {/* Central Shield */}
        <Animated.View
          style={[
            styles.shieldContainer,
            {
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          <Animated.View style={{ transform: [{ rotate: rotation }] }}>
            <Ionicons name="scan" size={34} color={Colors.text.inverse} />
          </Animated.View>
        </Animated.View>
      </View>

      {/* Title */}
      <Text style={styles.title}>Scanning for Threats</Text>
      <Text style={styles.subtitle}>
        Analyzing {params.inputType || 'content'} for social engineering indicators
      </Text>

      {/* Scan Steps */}
      <View style={[styles.stepsContainer, styles.stepsCard]}>
        {scanSteps.map((step, index) => (
          <View
            key={index}
            style={[
              styles.step,
              index <= currentStep && styles.stepActive,
              index < currentStep && styles.stepCompleted,
            ]}
          >
            <View
              style={[
                styles.stepIcon,
                index < currentStep && styles.stepIconDone,
                index === currentStep && styles.stepIconCurrent,
              ]}
            >
              {index < currentStep ? (
                <Ionicons name="checkmark" size={13} color={Colors.text.inverse} />
              ) : index === currentStep ? (
                <View style={styles.stepIconDot} />
              ) : null}
            </View>
            <Text
              style={[
                styles.stepText,
                index <= currentStep && styles.stepTextActive,
                index < currentStep && styles.stepTextCompleted,
              ]}
            >
              {step.text}
            </Text>
          </View>
        ))}
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressFill, { width: progressWidth }]}
          />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  radarContainer: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  ring: {
    position: 'absolute',
    borderRadius: BorderRadius.full,
    borderWidth: 2,
    borderColor: Colors.accent.secondary,
    backgroundColor: 'rgba(185, 190, 248, 0.18)',
  },
  ring1: {
    width: 100,
    height: 100,
  },
  ring2: {
    width: 130,
    height: 130,
  },
  ring3: {
    width: 160,
    height: 160,
  },
  shieldContainer: {
    width: 76,
    height: 76,
    borderRadius: 26,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  stepsContainer: {
    width: '100%',
    gap: 2,
    marginBottom: Spacing.lg,
  },
  stepsCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.sm,
    maxWidth: 480,
    ...Shadow.card,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
    paddingVertical: 9,
    paddingHorizontal: Spacing.sm + 4,
    borderRadius: BorderRadius.md,
  },
  stepActive: {
    backgroundColor: Colors.pastel.lavender,
  },
  stepCompleted: {
    backgroundColor: 'transparent',
  },
  stepIcon: {
    width: 22,
    height: 22,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  stepIconCurrent: {
    borderColor: Colors.accent.primary,
  },
  stepIconDot: {
    width: 8,
    height: 8,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primary,
  },
  stepText: {
    fontSize: FontSize.sm,
    color: Colors.text.muted,
  },
  stepTextActive: {
    color: Colors.text.primary,
    fontWeight: '700',
  },
  stepTextCompleted: {
    color: Colors.text.secondary,
    fontWeight: '400',
  },
  progressContainer: {
    width: '100%',
    maxWidth: 480,
    paddingHorizontal: Spacing.sm,
  },
  progressTrack: {
    height: 6,
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent.primary,
    borderRadius: BorderRadius.full,
  },
});
