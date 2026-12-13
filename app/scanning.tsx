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
import { Colors, Spacing, FontSize, BorderRadius } from '../src/theme/colors';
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
          <Animated.Text
            style={[
              styles.shieldIcon,
              { transform: [{ rotate: rotation }] },
            ]}
          >
            🛡️
          </Animated.Text>
        </Animated.View>
      </View>

      {/* Title */}
      <Text style={styles.title}>Scanning for Threats</Text>
      <Text style={styles.subtitle}>
        Analyzing {params.inputType || 'content'} for social engineering indicators
      </Text>

      {/* Scan Steps */}
      <View style={styles.stepsContainer}>
        {scanSteps.map((step, index) => (
          <View
            key={index}
            style={[
              styles.step,
              index <= currentStep && styles.stepActive,
              index < currentStep && styles.stepCompleted,
            ]}
          >
            <Text style={styles.stepIcon}>
              {index < currentStep ? '✅' : index === currentStep ? step.icon : '⬜'}
            </Text>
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
    paddingHorizontal: Spacing.xl,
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
    borderWidth: 1.5,
    borderColor: Colors.accent.primary,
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
    width: 70,
    height: 70,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.accent.primary,
  },
  shieldIcon: {
    fontSize: 36,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  stepsContainer: {
    width: '100%',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  stepActive: {
    backgroundColor: Colors.bg.card,
  },
  stepCompleted: {
    backgroundColor: 'transparent',
  },
  stepIcon: {
    fontSize: 16,
  },
  stepText: {
    fontSize: FontSize.sm,
    color: Colors.text.muted,
  },
  stepTextActive: {
    color: Colors.accent.primary,
    fontWeight: '600',
  },
  stepTextCompleted: {
    color: Colors.text.secondary,
    fontWeight: '400',
  },
  progressContainer: {
    width: '100%',
    paddingHorizontal: Spacing.md,
  },
  progressTrack: {
    height: 4,
    backgroundColor: Colors.bg.elevated,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent.primary,
    borderRadius: BorderRadius.full,
  },
});
