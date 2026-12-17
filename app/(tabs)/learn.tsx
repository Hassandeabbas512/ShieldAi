/**
 * ShieldAI Advanced Learning Center
 *
 * Hub with 4 modes:
 * 1. Modules - Interactive scenario-based learning
 * 2. Detective - Message dissection (tap red flags)
 * 3. Daily - Today's challenge
 * 4. Dashboard - Progress, badges, category proficiency
 *
 * Plus pre/post assessment entry points.
 */

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView,
  LayoutAnimation, Platform, UIManager, Dimensions, Animated,
} from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../../src/theme/colors';
import { LEARNING_MODULES, type LearningModule, type ScamChoice } from '../../src/data/learningModules';
import { DETECTIVE_SCENARIOS, type DetectiveScenario } from '../../src/data/detectiveScenarios';
import { ScamDetective } from '../../src/components/ScamDetective';
import { Ionicons } from '@expo/vector-icons';
import { topicIcon, choiceLetter } from '../../src/theme/topicIcons';
import { BADGES, LEVELS, getLevelFromPoints, getNextLevel, DAILY_CHALLENGES, getTodaysChallenge, PRE_ASSESSMENT, POST_ASSESSMENT } from '../../src/data/gamification';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const SCREEN_W = Dimensions.get('window').width;

type Tab = 'modules' | 'detective' | 'daily' | 'dashboard';
type Phase = 'hub' | 'module-intro' | 'module-scenario' | 'module-feedback' | 'module-takeaways' | 'detective-play' | 'assessment';

export default function LearnScreen() {
  const [tab, setTab] = useState<Tab>('modules');
  const [phase, setPhase] = useState<Phase>('hub');
  const [activeModule, setActiveModule] = useState<LearningModule | null>(null);
  const [activeDetective, setActiveDetective] = useState<DetectiveScenario | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<ScamChoice | null>(null);
  const [completedModules, setCompletedModules] = useState<Set<string>>(new Set());
  const [completedDetectives, setCompletedDetectives] = useState<Set<string>>(new Set());
  const [totalPoints, setTotalPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [badgesEarned, setBadgesEarned] = useState<Set<string>>(new Set());
  const [assessmentMode, setAssessmentMode] = useState<'pre' | 'post' | null>(null);
  const [assessmentAnswers, setAssessmentAnswers] = useState<number[]>([]);
  const [preScore, setPreScore] = useState<number | null>(null);
  const [postScore, setPostScore] = useState<number | null>(null);
  const [categoryStats, setCategoryStats] = useState<Record<string, { correct: number; total: number }>>({});

  const level = getLevelFromPoints(totalPoints);
  const nextLevel = getNextLevel(totalPoints);
  const daily = getTodaysChallenge();

  // --- Module handlers ---
  const startModule = (m: LearningModule) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveModule(m);
    setPhase('module-intro');
  };

  const handleChoice = (c: ScamChoice) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectedChoice(c);
    setPhase('module-feedback');
    if (c.isSafe) {
      setStreak(s => s + 1);
      setTotalPoints(p => p + 10);
    } else {
      setStreak(0);
    }
    if (activeModule) {
      setCategoryStats(prev => {
        const cat = activeModule.title;
        const existing = prev[cat] || { correct: 0, total: 0 };
        return { ...prev, [cat]: { correct: existing.correct + (c.isSafe ? 1 : 0), total: existing.total + 1 } };
      });
    }
  };

  const completeModule = () => {
    if (activeModule) {
      const newCompleted = new Set(completedModules);
      newCompleted.add(activeModule.id);
      setCompletedModules(newCompleted);
      setTotalPoints(p => p + 25);
      if (newCompleted.size === LEARNING_MODULES.length) {
        setBadgesEarned(prev => new Set(prev).add('all-modules'));
        setTotalPoints(p => p + 500);
      }
    }
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPhase('hub');
    setActiveModule(null);
    setSelectedChoice(null);
  };

  // --- Detective handlers ---
  const startDetective = (s: DetectiveScenario) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveDetective(s);
    setPhase('detective-play');
  };

  const completeDetective = (score: number, total: number) => {
    if (activeDetective) {
      const newCompleted = new Set(completedDetectives);
      newCompleted.add(activeDetective.id);
      setCompletedDetectives(newCompleted);
      setTotalPoints(p => p + score);
      setCategoryStats(prev => {
        const cat = activeDetective.category;
        const existing = prev[cat] || { correct: 0, total: 0 };
        return { ...prev, [cat]: { correct: existing.correct + Math.round(score / 10), total: existing.total + total } };
      });
      if (newCompleted.size >= 1 && !badgesEarned.has('first-detective')) {
        setBadgesEarned(prev => new Set(prev).add('first-detective'));
        setTotalPoints(p => p + 50);
      }
    }
  };

  // --- Assessment handlers ---
  const startAssessment = (mode: 'pre' | 'post') => {
    setAssessmentMode(mode);
    setAssessmentAnswers([]);
    setPhase('assessment');
  };

  const submitAssessment = () => {
    const questions = assessmentMode === 'pre' ? PRE_ASSESSMENT : POST_ASSESSMENT;
    let correct = 0;
    assessmentAnswers.forEach((ans, i) => {
      if (ans === questions[i].correctAnswer) correct++;
    });
    const score = Math.round((correct / questions.length) * 100);
    if (assessmentMode === 'pre') {
      setPreScore(score);
      setTotalPoints(p => p + 50);
      setBadgesEarned(prev => new Set(prev).add('pre-assessment'));
    } else {
      setPostScore(score);
      setTotalPoints(p => p + 100);
      setBadgesEarned(prev => new Set(prev).add('post-assessment'));
      if (preScore !== null && score > preScore) {
        setBadgesEarned(prev => new Set(prev).add('improved-score'));
        setTotalPoints(p => p + 150);
      }
    }
    setPhase('hub');
    setAssessmentMode(null);
  };

  const backToHub = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPhase('hub');
    setActiveModule(null);
    setActiveDetective(null);
    setSelectedChoice(null);
    setAssessmentMode(null);
  };

  // === MODULE FLOW ===
  if (phase === 'module-intro' && activeModule) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
          <TouchableOpacity onPress={backToHub} style={styles.backBtn}><Ionicons name="chevron-back" size={18} color={Colors.accent.secondary} /><Text style={styles.backBtnText}>Back</Text></TouchableOpacity>
          <View style={styles.introWrap}>
            <View style={styles.introIconBig}>
              <Ionicons name={topicIcon(activeModule.id)} size={34} color={Colors.text.primary} />
            </View>
            <Text style={styles.introTitle}>{activeModule.title}</Text>
            <Text style={styles.introTitleUrdu}>{activeModule.titleUrdu}</Text>
            <View style={styles.introLearnCard}>
              <Text style={styles.introLearnLabel}>What you will learn</Text>
              <Text style={styles.introLearnText}>{activeModule.whatYouLearn}</Text>
              <Text style={styles.introLearnUrdu}>{activeModule.whatYouLearnUrdu}</Text>
            </View>
            <TouchableOpacity style={styles.introStartBtn} activeOpacity={0.8} onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setPhase('module-scenario'); }}>
              <Text style={styles.introStartText}>Start</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (phase === 'module-scenario' && activeModule) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <TouchableOpacity onPress={backToHub} style={[styles.backBtn, { paddingHorizontal: 24 }]}><Ionicons name="chevron-back" size={18} color={Colors.accent.secondary} /><Text style={styles.backBtnText}>Back</Text></TouchableOpacity>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.scenarioLabel}>A message has arrived...</Text>
            <View style={styles.phoneSim}>
              <View style={styles.phoneSimHeader}>
                <Text style={styles.phoneSimType}>{activeModule.scenario.type === 'sms' ? 'SMS' : activeModule.scenario.type === 'call' ? 'Incoming Call' : activeModule.scenario.type === 'whatsapp' ? 'WhatsApp' : 'Email'}</Text>
                <Text style={styles.phoneSimTime}>{activeModule.scenario.time}</Text>
              </View>
              <View style={styles.phoneSimBody}>
                <Text style={styles.phoneSimSender}>{activeModule.scenario.sender}</Text>
                <View style={styles.messageBubble}><Text style={styles.messageText}>{activeModule.scenario.message}</Text></View>
              </View>
            </View>
            <Text style={styles.choicePrompt}>What do you do?</Text>
            <Text style={styles.choicePromptUrdu}>Aap kya karte hain?</Text>
            <View style={styles.choicesContainer}>
              {activeModule.choices.map((c, ci) => (
                <TouchableOpacity key={c.id} style={styles.choiceButton} activeOpacity={0.7} onPress={() => handleChoice(c)}>
                  <View style={styles.choiceLetter}><Text style={styles.choiceLetterText}>{choiceLetter(ci)}</Text></View>
                  <View style={styles.choiceTextWrap}>
                    <Text style={styles.choiceText}>{c.text}</Text>
                    <Text style={styles.choiceTextUrdu}>{c.textUrdu}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'module-feedback' && activeModule && selectedChoice) {
    const isSafe = selectedChoice.isSafe;
    const isDangerous = selectedChoice.severity === 'dangerous';
    const bg = isSafe ? Colors.success : selectedChoice.severity === 'risky' ? Colors.warning : Colors.danger;
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: bg + '08' }]}>
        <View style={styles.container}>
          <ScrollView contentContainerStyle={[styles.content, { alignItems: 'center', paddingTop: 40 }]} showsVerticalScrollIndicator={false}>
            <View style={[styles.feedbackIconBig, { backgroundColor: bg + '20' }]}>
              <Ionicons name={isSafe ? 'checkmark' : isDangerous ? 'close' : 'alert'} size={38} color={bg} />
            </View>
            <Text style={[styles.feedbackLabel, { color: bg }]}>{isSafe ? 'Safe choice' : isDangerous ? 'Dangerous choice' : 'Risky choice'}</Text>
            <Text style={styles.feedbackLabelUrdu}>{isSafe ? 'Sahi faisla!' : isDangerous ? 'Khatarnak!' : 'Ehtiyat!'}</Text>
            <View style={styles.feedbackChoiceCard}>
              <Text style={styles.feedbackChoiceLabel}>You chose</Text>
              <Text style={styles.feedbackChoiceText}>{selectedChoice.text}</Text>
            </View>
            <View style={[styles.consequenceCard, { borderColor: bg + '40', backgroundColor: bg + '08' }]}>
              <Text style={styles.consequenceHeader}>What happened:</Text>
              <Text style={styles.consequenceText}>{selectedChoice.consequence}</Text>
              <View style={styles.consequenceDivider} />
              <Text style={styles.consequenceUrdu}>{selectedChoice.consequenceUrdu}</Text>
            </View>
            <TouchableOpacity style={[styles.feedbackContinueBtn, { backgroundColor: bg }]} activeOpacity={0.8} onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setPhase('module-takeaways'); }}>
              <Text style={styles.feedbackContinueText}>Continue</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'module-takeaways' && activeModule) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.takeawayHeader}>
              <Text style={styles.takeawayTitle}>Key Takeaways</Text>
              <Text style={styles.takeawayTitleUrdu}>Yaad rakhein</Text>
            </View>
            <View style={styles.takeawayList}>
              {activeModule.takeaways.map((t, i) => (
                <View key={i} style={styles.takeawayItem}>
                  <View style={styles.takeawayItemIcon}><Text style={styles.takeawayItemIconText}>{i + 1}</Text></View>
                  <View style={styles.takeawayItemText}>
                    <Text style={styles.takeawayItemTextEn}>{t.text}</Text>
                    <Text style={styles.takeawayItemTextUrdu}>{t.textUrdu}</Text>
                  </View>
                </View>
              ))}
            </View>
            <View style={styles.impactCard}>
              <View style={styles.impactHeader}><Text style={styles.impactTitle}>Real-life impact</Text></View>
              <Text style={styles.impactText}>{activeModule.realLifeImpact}</Text>
              <View style={styles.impactDivider} />
              <Text style={styles.impactUrdu}>{activeModule.realLifeImpactUrdu}</Text>
            </View>
            <View style={styles.completionCard}>
              <Ionicons name="checkmark-circle" size={36} color={Colors.success} style={{ marginBottom: 6 }} />
              <Text style={styles.completionText}>Module complete</Text>
            </View>
            <TouchableOpacity style={styles.doneBtn} activeOpacity={0.8} onPress={completeModule}><Text style={styles.doneBtnText}>Back to modules</Text></TouchableOpacity>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // === DETECTIVE FLOW ===
  if (phase === 'detective-play' && activeDetective) {
    return <ScamDetective scenario={activeDetective} onComplete={completeDetective} onBack={backToHub} />;
  }

  // === ASSESSMENT FLOW ===
  if (phase === 'assessment' && assessmentMode) {
    const questions = assessmentMode === 'pre' ? PRE_ASSESSMENT : POST_ASSESSMENT;
    const currentIdx = assessmentAnswers.length;
    const isComplete = currentIdx >= questions.length;

    if (isComplete) {
      let correct = 0;
      assessmentAnswers.forEach((ans, i) => { if (ans === questions[i].correctAnswer) correct++; });
      const score = Math.round((correct / questions.length) * 100);
      return (
        <SafeAreaView style={styles.safe}>
          <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <View style={styles.assessmentResultWrap}>
              <View style={styles.assessmentResultIcon}>
                <Ionicons name={assessmentMode === 'pre' ? 'clipboard-outline' : 'school-outline'} size={30} color={Colors.text.primary} />
              </View>
              <Text style={styles.assessmentResultTitle}>{assessmentMode === 'pre' ? 'Pre-test complete' : 'Post-test complete'}</Text>
              <Text style={styles.assessmentScore}>{score}%</Text>
              <Text style={styles.assessmentCorrect}>{correct} out of {questions.length} correct</Text>
              {assessmentMode === 'post' && preScore !== null && (
                <View style={[styles.improvementCard, { backgroundColor: score > preScore ? Colors.successMuted : Colors.warningMuted, borderColor: 'transparent' }]}>
                  <Text style={styles.improvementLabel}>Improvement</Text>
                  <Text style={[styles.improvementValue, { color: score > preScore ? Colors.success : Colors.warning }]}>
                    {score > preScore ? `+${score - preScore}% better` : `No improvement. Pre: ${preScore}%, post: ${score}%`}
                  </Text>
                </View>
              )}
              <TouchableOpacity style={styles.doneBtn} onPress={submitAssessment} activeOpacity={0.8}>
                <Text style={styles.doneBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      );
    }

    const q = questions[currentIdx];
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <TouchableOpacity onPress={backToHub} style={[styles.backBtn, { paddingHorizontal: 24 }]}><Ionicons name="chevron-back" size={18} color={Colors.accent.secondary} /><Text style={styles.backBtnText}>Back</Text></TouchableOpacity>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.assessProgress}>
              <Text style={styles.assessProgressText}>Question {currentIdx + 1} of {questions.length}</Text>
              <View style={styles.assessProgressBar}>
                <View style={[styles.assessProgressFill, { width: `${((currentIdx) / questions.length) * 100}%` }]} />
              </View>
            </View>
            <View style={styles.assessCategoryBadge}>
              <Text style={styles.assessCategoryText}>{q.category}</Text>
            </View>
            <Text style={styles.assessQuestion}>{q.question}</Text>
            <Text style={styles.assessQuestionUrdu}>{q.questionUrdu}</Text>
            <View style={styles.assessOptions}>
              {q.options.map((opt, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.assessOptionBtn,
                    assessmentAnswers[currentIdx] === i && { borderColor: Colors.accent.primary, borderWidth: 2, backgroundColor: Colors.accent.primaryMuted },
                  ]}
                  activeOpacity={0.7}
                  onPress={() => {
                    const newAns = [...assessmentAnswers];
                    newAns[currentIdx] = i;
                    setAssessmentAnswers(newAns);
                  }}
                >
                  <Text style={styles.assessOptionText}>{opt}</Text>
                  <Text style={styles.assessOptionUrdu}>{q.optionsUrdu[i]}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.assessNextBtn, assessmentAnswers[currentIdx] === undefined && { opacity: 0.4 }]}
              disabled={assessmentAnswers[currentIdx] === undefined}
              activeOpacity={0.8}
              onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setAssessmentAnswers([...assessmentAnswers]); }}
            >
              <Text style={styles.assessNextText}>{currentIdx === questions.length - 1 ? 'Submit' : 'Next'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  // === HUB ===
  const totalCompleted = completedModules.size + completedDetectives.size;
  const totalPossible = LEARNING_MODULES.length + DETECTIVE_SCENARIOS.length;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header with level + points */}
        <View style={styles.hubHeader}>
          <View style={styles.hubHeaderLeft}>
            <View style={styles.hubLevelIcon}>
              <Ionicons name="ribbon-outline" size={22} color={Colors.text.inverse} />
            </View>
            <View>
              <Text style={styles.hubLevelName}>{level.name}</Text>
              <Text style={styles.hubLevelUrdu}>{level.nameUrdu}</Text>
            </View>
          </View>
          <View style={styles.hubHeaderRight}>
            <View style={styles.pointsBadge}>
              <Text style={styles.pointsValue}>{totalPoints}</Text>
              <Text style={styles.pointsLabel}>PTS</Text>
            </View>
            {streak > 1 && (
              <View style={styles.streakBadge}>
                <Ionicons name="flame-outline" size={14} color={Colors.warning} />
                <Text style={styles.streakText}>{streak}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Level progress bar */}
        {nextLevel && (
          <View style={styles.levelProgressWrap}>
            <Text style={styles.levelProgressLabel}>Next level: {nextLevel.name}</Text>
            <View style={styles.levelProgressBar}>
              <View style={[styles.levelProgressFill, { width: `${Math.min(100, (totalPoints / nextLevel.pointsRequired) * 100)}%` }]} />
            </View>
            <Text style={styles.levelProgressPts}>{totalPoints} / {nextLevel.pointsRequired} pts</Text>
          </View>
        )}

        {/* Assessment Banner */}
        {preScore === null && (
          <TouchableOpacity style={styles.assessBanner} activeOpacity={0.8} onPress={() => startAssessment('pre')}>
            <View style={styles.assessBannerLeft}>
              <Ionicons name="clipboard-outline" size={24} color={Colors.text.primary} />
              <View>
                <Text style={styles.assessBannerTitle}>Pre-training test</Text>
                <Text style={styles.assessBannerSub}>Test your current knowledge (8 questions)</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.text.primary} />
          </TouchableOpacity>
        )}
        {preScore !== null && postScore === null && (
          <TouchableOpacity style={[styles.assessBanner, { backgroundColor: Colors.pastel.mint }]} activeOpacity={0.8} onPress={() => startAssessment('post')}>
            <View style={styles.assessBannerLeft}>
              <Ionicons name="school-outline" size={24} color={Colors.text.primary} />
              <View>
                <Text style={styles.assessBannerTitle}>Post-training test</Text>
                <Text style={styles.assessBannerSub}>See how much you have improved. Pre-test: {preScore}%</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.text.primary} />
          </TouchableOpacity>
        )}
        {preScore !== null && postScore !== null && (
          <View style={styles.assessmentCompleteCard}>
            <Ionicons name="school-outline" size={24} color={Colors.success} />
            <View>
              <Text style={styles.assessmentCompleteTitle}>Tests complete</Text>
              <Text style={styles.assessmentCompleteSub}>Pre: {preScore}%, post: {postScore}% {postScore > preScore ? `(+${postScore - preScore}%)` : ''}</Text>
            </View>
          </View>
        )}

        {/* Tab Selector */}
        <View style={styles.tabBar}>
          {([
            { key: 'modules', label: 'Modules' },
            { key: 'detective', label: 'Detective' },
            { key: 'daily', label: 'Daily' },
            { key: 'dashboard', label: 'Progress' },
          ] as { key: Tab; label: string }[]).map(t => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, tab === t.key && styles.tabActive]}
              onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setTab(t.key); }}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* MODULES TAB */}
        {tab === 'modules' && (
          <View>
            <Text style={styles.tabHeader}>Interactive Modules</Text>
            <Text style={styles.tabSubheader}>{completedModules.size}/{LEARNING_MODULES.length} completed</Text>
            <View style={styles.grid}>
              {LEARNING_MODULES.map((m) => {
                const done = completedModules.has(m.id);
                return (
                  <TouchableOpacity key={m.id} style={[styles.moduleCard, done && { borderColor: Colors.success, borderWidth: 1.5 }]} activeOpacity={0.8} onPress={() => startModule(m)}>
                    {done && <View style={styles.completedBadge}><Ionicons name="checkmark" size={13} color="#fff" /></View>}
                    <View style={styles.moduleIconWrap}>
                      <Ionicons name={topicIcon(m.id)} size={22} color={Colors.text.primary} />
                    </View>
                    <Text style={styles.moduleTitle} numberOfLines={1}>{m.title}</Text>
                    <Text style={styles.moduleTitleUrdu} numberOfLines={1}>{m.titleUrdu}</Text>
                    <View style={styles.moduleMeta}>
                      <View style={[styles.diffBadge, { backgroundColor: m.difficulty === 'Beginner' ? Colors.successMuted : m.difficulty === 'Intermediate' ? Colors.warningMuted : Colors.dangerMuted }]}>
                        <Text style={[styles.diffText, { color: m.difficulty === 'Beginner' ? Colors.success : m.difficulty === 'Intermediate' ? Colors.warning : Colors.danger }]}>{m.difficulty}</Text>
                      </View>
                      <Text style={styles.moduleDuration}>{m.duration}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* DETECTIVE TAB */}
        {tab === 'detective' && (
          <View>
            <Text style={styles.tabHeader}>Scam Detective</Text>
            <Text style={styles.tabSubheader}>Tap suspicious words to identify red flags</Text>
            <Text style={styles.tabSubheaderUrdu}>Suspicious words tap karo aur red flags dhundo</Text>
            <View style={styles.grid}>
              {DETECTIVE_SCENARIOS.map((s) => {
                const done = completedDetectives.has(s.id);
                return (
                  <TouchableOpacity key={s.id} style={[styles.moduleCard, done && { borderColor: Colors.success, borderWidth: 1.5 }]} activeOpacity={0.8} onPress={() => startDetective(s)}>
                    {done && <View style={styles.completedBadge}><Ionicons name="checkmark" size={13} color="#fff" /></View>}
                    <View style={styles.moduleIconWrap}>
                      <Ionicons name={topicIcon(s.id)} size={22} color={Colors.text.primary} />
                    </View>
                    <Text style={styles.moduleTitle} numberOfLines={1}>{s.title}</Text>
                    <Text style={styles.moduleTitleUrdu} numberOfLines={1}>{s.titleUrdu}</Text>
                    <View style={styles.moduleMeta}>
                      <View style={[styles.diffBadge, { backgroundColor: s.isScam ? Colors.dangerMuted : Colors.successMuted }]}>
                        <Text style={[styles.diffText, { color: s.isScam ? Colors.danger : Colors.success }]}>{s.isScam ? 'Scam' : 'Legit'}</Text>
                      </View>
                      <Text style={styles.moduleDuration}>{s.redFlags.length} flags</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* DAILY TAB */}
        {tab === 'daily' && (
          <View>
            <Text style={styles.tabHeader}>Daily Challenge</Text>
            <Text style={styles.tabSubheader}>New challenge every day</Text>
            <View style={styles.dailyCard}>
              <View style={styles.dailyHeader}>
                <View style={styles.dailyIcon}>
                  <Ionicons name={daily.type === 'detective' ? 'search-outline' : 'chatbubbles-outline'} size={22} color={Colors.text.primary} />
                </View>
                <View>
                  <Text style={styles.dailyTitle}>{daily.title}</Text>
                  <Text style={styles.dailyTitleUrdu}>{daily.titleUrdu}</Text>
                </View>
              </View>
              <Text style={styles.dailyDesc}>{daily.description}</Text>
              <Text style={styles.dailyDescUrdu}>{daily.descriptionUrdu}</Text>
              <View style={styles.dailyMeta}>
                <View style={[styles.diffBadge, { backgroundColor: daily.difficulty === 'Beginner' ? Colors.successMuted : daily.difficulty === 'Intermediate' ? Colors.warningMuted : Colors.dangerMuted }]}>
                  <Text style={[styles.diffText, { color: daily.difficulty === 'Beginner' ? Colors.success : daily.difficulty === 'Intermediate' ? Colors.warning : Colors.danger }]}>{daily.difficulty}</Text>
                </View>
                <Text style={styles.dailyPoints}>+{daily.points} pts</Text>
              </View>
              <TouchableOpacity style={styles.dailyStartBtn} activeOpacity={0.8} onPress={() => {
                if (daily.type === 'detective') {
                  const sc = DETECTIVE_SCENARIOS.find(s => s.id === daily.scenarioId);
                  if (sc) startDetective(sc);
                } else {
                  const mod = LEARNING_MODULES.find(m => m.id === daily.scenarioId);
                  if (mod) startModule(mod);
                }
              }}>
                <Text style={styles.dailyStartText}>Start challenge</Text>
              </TouchableOpacity>
            </View>

            {/* This week's challenges */}
            <Text style={styles.weekHeader}>This Week</Text>
            {DAILY_CHALLENGES.map((dc) => (
              <View key={dc.id} style={styles.weekItem}>
                <Ionicons name={dc.type === 'detective' ? 'search-outline' : 'chatbubbles-outline'} size={18} color={Colors.text.secondary} />
                <View style={styles.weekContent}>
                  <Text style={styles.weekTitle}>{dc.title}</Text>
                  <Text style={styles.weekPts}>+{dc.points} pts</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* DASHBOARD TAB */}
        {tab === 'dashboard' && (
          <View>
            <Text style={styles.tabHeader}>Your Progress</Text>
            <Text style={styles.tabSubheader}>{totalCompleted} / {totalPossible} activities completed</Text>

            {/* Overall progress */}
            <View style={styles.dashCard}>
              <Text style={styles.dashCardTitle}>Overall Progress</Text>
              <View style={styles.dashProgressTrack}>
                <View style={[styles.dashProgressFill, { width: `${(totalCompleted / totalPossible) * 100}%` }]} />
              </View>
              <Text style={styles.dashProgressPct}>{Math.round((totalCompleted / totalPossible) * 100)}%</Text>
            </View>

            {/* Category Proficiency */}
            <Text style={styles.dashSectionTitle}>Category Proficiency</Text>
            <View style={styles.dashCard}>
              {Object.keys(categoryStats).length === 0 ? (
                <Text style={styles.dashEmptyText}>Complete activities to see your category scores</Text>
              ) : (
                Object.entries(categoryStats).map(([cat, stats]) => {
                  const pct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
                  return (
                    <View key={cat} style={styles.catRow}>
                      <Text style={styles.catName}>{cat}</Text>
                      <View style={styles.catBarWrap}>
                        <View style={[styles.catBarFill, { width: `${pct}%`, backgroundColor: pct >= 70 ? Colors.success : pct >= 40 ? Colors.warning : Colors.danger }]} />
                      </View>
                      <Text style={styles.catPct}>{pct}%</Text>
                    </View>
                  );
                })
              )}
            </View>

            {/* Assessment scores */}
            {(preScore !== null || postScore !== null) && (
              <View>
                <Text style={styles.dashSectionTitle}>Assessment Scores</Text>
                <View style={styles.assessScoreRow}>
                  {preScore !== null && (
                    <View style={styles.assessScoreCard}>
                      <Text style={styles.assessScoreLabel}>Pre-Test</Text>
                      <Text style={styles.assessScoreValue}>{preScore}%</Text>
                    </View>
                  )}
                  {postScore !== null && (
                    <View style={styles.assessScoreCard}>
                      <Text style={styles.assessScoreLabel}>Post-Test</Text>
                      <Text style={styles.assessScoreValue}>{postScore}%</Text>
                    </View>
                  )}
                  {preScore !== null && postScore !== null && (
                    <View style={[styles.assessScoreCard, { backgroundColor: postScore > preScore ? Colors.successMuted : Colors.warningMuted }]}>
                      <Text style={styles.assessScoreLabel}>Change</Text>
                      <Text style={[styles.assessScoreValue, { color: postScore > preScore ? Colors.success : Colors.warning }]}>
                        {postScore > preScore ? '+' : ''}{postScore - preScore}%
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Badges */}
            <Text style={styles.dashSectionTitle}>Badges ({badgesEarned.size}/{BADGES.length})</Text>
            <View style={styles.badgesGrid}>
              {BADGES.map(b => {
                const earned = badgesEarned.has(b.id);
                return (
                  <View key={b.id} style={[styles.badgeCard, !earned && { opacity: 0.3 }]}>
                    <Ionicons name="ribbon-outline" size={22} color={Colors.text.primary} style={{ marginBottom: 6 }} />
                    <Text style={styles.badgeName} numberOfLines={1}>{b.name}</Text>
                    <Text style={styles.badgePts}>+{b.points}</Text>
                    {earned && <Ionicons name="checkmark-circle" size={14} color={Colors.success} style={styles.badgeEarned} />}
                  </View>
                );
              })}
            </View>

            {/* Stats */}
            <View style={styles.statsFooter}>
              <View style={styles.statItem}><Text style={styles.statValue}>{completedModules.size}</Text><Text style={styles.statLabel}>Modules</Text></View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}><Text style={styles.statValue}>{completedDetectives.size}</Text><Text style={styles.statLabel}>Detective</Text></View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}><Text style={styles.statValue}>{badgesEarned.size}</Text><Text style={styles.statLabel}>Badges</Text></View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}><Text style={styles.statValue}>{totalPoints}</Text><Text style={styles.statLabel}>Points</Text></View>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  container: { flex: 1 },
  content: { padding: 24, paddingBottom: 40 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 8, marginBottom: 8 },
  backBtnText: { fontSize: 15, color: Colors.accent.secondary, fontWeight: '600' },
  // Hub header
  hubHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  hubHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hubHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hubLevelIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: Colors.accent.primary, alignItems: 'center', justifyContent: 'center' },
  hubLevelName: { fontSize: 18, fontWeight: '700', color: Colors.text.primary },
  hubLevelUrdu: { fontSize: 13, color: Colors.text.secondary },
  pointsBadge: { backgroundColor: Colors.bg.card, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, ...Shadow.card },
  pointsValue: { fontSize: 16, fontWeight: '800', color: Colors.text.primary, textAlign: 'center' },
  pointsLabel: { fontSize: 9, color: Colors.text.secondary, textAlign: 'center', fontWeight: '700' },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.warningMuted, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  streakIcon: { fontSize: 14 },
  streakText: { fontSize: 13, fontWeight: '700', color: Colors.warning },
  // Level progress
  levelProgressWrap: { marginBottom: 16 },
  levelProgressLabel: { fontSize: 11, color: Colors.text.muted, marginBottom: 4 },
  levelProgressBar: { height: 8, backgroundColor: Colors.bg.card, borderRadius: 999, overflow: 'hidden', marginBottom: 4 },
  levelProgressFill: { height: '100%', backgroundColor: Colors.accent.primary, borderRadius: 999 },
  levelProgressPts: { fontSize: 10, color: Colors.text.muted },
  // Assessment banner
  assessBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.bg.card, borderRadius: 14, padding: 16, marginBottom: 16, ...Shadow.card },
  assessBannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  assessBannerIcon: { fontSize: 28 },
  assessBannerTitle: { fontSize: 15, fontWeight: '700', color: Colors.text.primary },
  assessBannerSub: { fontSize: 12, color: Colors.text.secondary, marginTop: 2 },
  assessBannerArrow: { fontSize: 22, color: Colors.text.primary },
  assessmentCompleteCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.successMuted, borderRadius: 14, padding: 16, marginBottom: 16 },
  assessmentCompleteIcon: { fontSize: 28 },
  assessmentCompleteTitle: { fontSize: 15, fontWeight: '700', color: Colors.success },
  assessmentCompleteSub: { fontSize: 12, color: Colors.text.secondary, marginTop: 2 },
  // Tabs
  tabBar: { flexDirection: 'row', gap: 4, marginBottom: 20, backgroundColor: Colors.bg.elevated, borderRadius: 10, padding: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 8 },
  tabActive: { backgroundColor: Colors.bg.card, ...Shadow.card },
  tabIcon: { fontSize: 16, opacity: 0.5 },
  tabIconActive: { opacity: 1 },
  tabLabel: { fontSize: 13, color: Colors.text.secondary, fontWeight: '500' },
  tabLabelActive: { color: Colors.text.primary, fontWeight: '700' },
  // Tab content
  tabHeader: { fontSize: 18, fontWeight: '700', color: Colors.text.primary, marginBottom: 4 },
  tabSubheader: { fontSize: 13, color: Colors.text.secondary, marginBottom: 2 },
  tabSubheaderUrdu: { fontSize: 12, color: Colors.text.muted, marginBottom: 16, fontStyle: 'italic' },
  // Grid
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  moduleCard: { width: (SCREEN_W - 48 - 12) / 2, backgroundColor: Colors.bg.card, borderRadius: 14, padding: 14, position: 'relative', ...Shadow.card },
  completedBadge: { position: 'absolute', top: 8, right: 8, width: 22, height: 22, borderRadius: 999, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  completedBadgeText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  moduleIconWrap: { width: 42, height: 42, borderRadius: 10, backgroundColor: Colors.bg.elevated, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  moduleIcon: { fontSize: 26 },
  moduleTitle: { fontSize: 13, fontWeight: '700', color: Colors.text.primary, marginBottom: 2 },
  moduleTitleUrdu: { fontSize: 11, color: Colors.text.muted, marginBottom: 10 },
  moduleMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  diffBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  diffText: { fontSize: 10, fontWeight: '600' },
  moduleDuration: { fontSize: 10, color: Colors.text.muted },
  // Scenario
  scenarioLabel: { fontSize: 15, fontWeight: '600', color: Colors.text.secondary, marginBottom: 16 },
  phoneSim: { backgroundColor: Colors.bg.card, borderRadius: 14, overflow: 'hidden', marginBottom: 28, ...Shadow.card },
  phoneSimHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, paddingHorizontal: 16, backgroundColor: Colors.bg.elevated },
  phoneSimType: { fontSize: 12, fontWeight: '600', color: Colors.text.secondary },
  phoneSimTime: { fontSize: 11, color: Colors.text.muted },
  phoneSimBody: { padding: 16 },
  phoneSimSender: { fontSize: 15, fontWeight: '700', color: Colors.text.primary, marginBottom: 8 },
  messageBubble: { backgroundColor: Colors.bg.elevated, borderRadius: 12, padding: 16 },
  messageText: { fontSize: 15, color: Colors.text.primary, lineHeight: 22 },
  choicePrompt: { fontSize: 18, fontWeight: '700', color: Colors.text.primary, marginBottom: 2 },
  choicePromptUrdu: { fontSize: 15, color: Colors.text.secondary, marginBottom: 16 },
  choicesContainer: { gap: 10 },
  choiceButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.bg.card, borderRadius: 12, padding: 14, gap: 14, ...Shadow.card },
  choiceLetter: { width: 30, height: 30, borderRadius: 8, backgroundColor: Colors.bg.elevated, alignItems: 'center', justifyContent: 'center' },
  choiceLetterText: { fontSize: 14, fontWeight: '700', color: Colors.text.primary },
  choiceTextWrap: { flex: 1 },
  choiceText: { fontSize: 15, color: Colors.text.primary, fontWeight: '500', lineHeight: 20 },
  choiceTextUrdu: { fontSize: 13, color: Colors.text.muted, marginTop: 2 },
  choiceArrow: { fontSize: 20, color: Colors.text.muted },
  // Feedback
  feedbackIconBig: { width: 72, height: 72, borderRadius: 999, backgroundColor: Colors.bg.card, alignItems: 'center', justifyContent: 'center', marginBottom: 20, ...Shadow.card },
  feedbackIconText: { fontSize: 36 },
  feedbackLabel: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  feedbackLabelUrdu: { fontSize: 18, color: Colors.text.secondary, marginTop: 4, marginBottom: 24 },
  feedbackChoiceCard: { backgroundColor: Colors.bg.card, borderRadius: 12, padding: 16, width: '100%', marginBottom: 24, alignItems: 'center', ...Shadow.card },
  feedbackChoiceLabel: { fontSize: 11, color: Colors.text.muted, marginBottom: 4, fontWeight: '600' },
  feedbackChoiceText: { fontSize: 15, color: Colors.text.primary, textAlign: 'center', fontWeight: '500' },
  consequenceCard: { borderRadius: 14, padding: 20, width: '100%', borderWidth: 1, marginBottom: 28 },
  consequenceHeader: { fontSize: 15, fontWeight: '700', color: Colors.text.primary, marginBottom: 8 },
  consequenceText: { fontSize: 15, color: Colors.text.primary, lineHeight: 22 },
  consequenceDivider: { height: 1, backgroundColor: Colors.border, marginVertical: 16 },
  consequenceUrdu: { fontSize: 13, color: Colors.text.secondary, lineHeight: 20, fontStyle: 'italic' },
  feedbackContinueBtn: { paddingHorizontal: 32, paddingVertical: 15, borderRadius: 12, width: '100%', alignItems: 'center' },
  feedbackContinueText: { fontSize: 18, fontWeight: '700', color: '#fff' },
  // Takeaways
  takeawayHeader: { alignItems: 'center', marginTop: 24, marginBottom: 32 },
  takeawayIcon: { fontSize: 40, marginBottom: 8 },
  takeawayTitle: { fontSize: 22, fontWeight: '700', color: Colors.text.primary },
  takeawayTitleUrdu: { fontSize: 15, color: Colors.text.secondary, marginTop: 2 },
  takeawayList: { gap: 12, marginBottom: 32 },
  takeawayItem: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: Colors.bg.card, borderRadius: 12, padding: 14, ...Shadow.card },
  takeawayItemIcon: { width: 30, height: 30, borderRadius: 999, backgroundColor: Colors.accent.primary, alignItems: 'center', justifyContent: 'center' },
  takeawayItemIconText: { fontSize: 13, fontWeight: '700', color: Colors.text.inverse },
  takeawayItemText: { flex: 1 },
  takeawayItemTextEn: { fontSize: 15, color: Colors.text.primary, fontWeight: '500', lineHeight: 20 },
  takeawayItemTextUrdu: { fontSize: 13, color: Colors.text.secondary, marginTop: 2, lineHeight: 18 },
  impactCard: { backgroundColor: Colors.dangerMuted, borderRadius: 14, padding: 20, marginBottom: 28 },
  impactHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  impactIcon: { fontSize: 20 },
  impactTitle: { fontSize: 15, fontWeight: '700', color: Colors.danger },
  impactText: { fontSize: 13, color: Colors.text.primary, lineHeight: 20 },
  impactDivider: { height: 1, backgroundColor: 'rgba(217, 63, 68, 0.2)', marginVertical: 8 },
  impactUrdu: { fontSize: 13, color: Colors.text.secondary, lineHeight: 20, fontStyle: 'italic' },
  completionCard: { alignItems: 'center', backgroundColor: Colors.successMuted, borderRadius: 14, padding: 24, marginBottom: 20 },
  completionBadge: { fontSize: 48, marginBottom: 8 },
  completionText: { fontSize: 18, fontWeight: '700', color: Colors.success },
  doneBtn: { backgroundColor: Colors.accent.primary, paddingHorizontal: 32, paddingVertical: 15, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  doneBtnText: { fontSize: 18, fontWeight: '700', color: Colors.text.inverse },
  // Daily
  dailyCard: { backgroundColor: Colors.bg.card, borderRadius: 14, padding: 20, marginBottom: 24, ...Shadow.card },
  dailyHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  dailyIcon: { width: 44, height: 44, borderRadius: 10, backgroundColor: Colors.bg.elevated, alignItems: 'center', justifyContent: 'center' },
  dailyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text.primary },
  dailyTitleUrdu: { fontSize: 14, color: Colors.text.secondary, marginTop: 2 },
  dailyDesc: { fontSize: 14, color: Colors.text.primary, lineHeight: 20, marginBottom: 4 },
  dailyDescUrdu: { fontSize: 13, color: Colors.text.secondary, lineHeight: 18, fontStyle: 'italic', marginBottom: 16 },
  dailyMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  dailyPoints: { fontSize: 14, fontWeight: '800', color: Colors.text.primary },
  dailyStartBtn: { backgroundColor: Colors.accent.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  dailyStartText: { fontSize: 16, fontWeight: '700', color: Colors.text.inverse },
  weekHeader: { fontSize: 15, fontWeight: '700', color: Colors.text.primary, marginBottom: 12 },
  weekItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  weekIcon: { fontSize: 20 },
  weekContent: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  weekTitle: { fontSize: 14, color: Colors.text.primary, flex: 1 },
  weekPts: { fontSize: 12, color: Colors.success, fontWeight: '700' },
  // Dashboard
  dashCard: { backgroundColor: Colors.bg.card, borderRadius: 12, padding: 20, ...Shadow.card, marginBottom: 20 },
  dashCardTitle: { fontSize: 14, fontWeight: '600', color: Colors.text.primary, marginBottom: 12 },
  dashProgressTrack: { height: 10, backgroundColor: Colors.bg.elevated, borderRadius: 999, overflow: 'hidden', marginBottom: 8 },
  dashProgressFill: { height: '100%', backgroundColor: Colors.accent.primary, borderRadius: 999 },
  dashProgressPct: { fontSize: 12, color: Colors.text.muted, textAlign: 'right' },
  dashSectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text.primary, marginBottom: 12 },
  dashEmptyText: { fontSize: 13, color: Colors.text.muted, textAlign: 'center', paddingVertical: 20 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  catName: { fontSize: 13, color: Colors.text.secondary, width: 110 },
  catBarWrap: { flex: 1, height: 8, backgroundColor: Colors.bg.elevated, borderRadius: 999, overflow: 'hidden' },
  catBarFill: { height: '100%', borderRadius: 999 },
  catPct: { fontSize: 12, color: Colors.text.muted, width: 36, textAlign: 'right' },
  assessScoreRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  assessScoreCard: { flex: 1, backgroundColor: Colors.bg.card, borderRadius: 12, padding: 16, ...Shadow.card, alignItems: 'center' },
  assessScoreLabel: { fontSize: 11, color: Colors.text.muted, marginBottom: 4 },
  assessScoreValue: { fontSize: 24, fontWeight: '700', color: Colors.text.primary },
  badgesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  badgeCard: { width: (SCREEN_W - 48 - 16) / 3, backgroundColor: Colors.bg.card, borderRadius: 12, padding: 12, alignItems: 'center', position: 'relative', ...Shadow.card },
  badgeIcon: { fontSize: 24, marginBottom: 6 },
  badgeName: { fontSize: 10, color: Colors.text.primary, fontWeight: '600', textAlign: 'center', marginBottom: 2 },
  badgePts: { fontSize: 9, color: Colors.text.muted },
  badgeEarned: { position: 'absolute', top: 6, right: 6 },
  // Stats footer
  statsFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16, padding: 20, backgroundColor: Colors.bg.card, borderRadius: 12, ...Shadow.card },
  statItem: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 20, fontWeight: '800', color: Colors.text.primary },
  statLabel: { fontSize: 10, color: Colors.text.muted, marginTop: 2 },
  statDivider: { width: 1, height: 28, backgroundColor: Colors.border },
  // Intro
  introWrap: { alignItems: 'center', paddingTop: 32 },
  introIconBig: { width: 76, height: 76, borderRadius: 18, backgroundColor: Colors.bg.card, alignItems: 'center', justifyContent: 'center', marginBottom: 24, ...Shadow.card },
  introIconText: { fontSize: 40 },
  introTitle: { fontSize: 24, fontWeight: '700', color: Colors.text.primary, textAlign: 'center' },
  introTitleUrdu: { fontSize: 15, color: Colors.text.secondary, marginTop: 4, textAlign: 'center' },
  introMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, marginBottom: 24 },
  introDuration: { fontSize: 13, color: Colors.text.muted },
  introLearnCard: { backgroundColor: Colors.bg.card, borderRadius: 14, padding: 20, width: '100%', marginBottom: 28, ...Shadow.card },
  introLearnLabel: { fontSize: 11, fontWeight: '600', color: Colors.accent.secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  introLearnText: { fontSize: 15, color: Colors.text.primary, lineHeight: 22 },
  introLearnUrdu: { fontSize: 13, color: Colors.text.secondary, lineHeight: 20, marginTop: 8, fontStyle: 'italic' },
  introStartBtn: { backgroundColor: Colors.accent.primary, paddingHorizontal: 32, paddingVertical: 15, borderRadius: 12, width: '100%', alignItems: 'center' },
  introStartText: { fontSize: 18, fontWeight: '700', color: Colors.text.inverse },
  // Assessment
  assessProgress: { marginBottom: 20 },
  assessProgressText: { fontSize: 12, color: Colors.text.muted, marginBottom: 6 },
  assessProgressBar: { height: 6, backgroundColor: Colors.bg.card, borderRadius: 999, overflow: 'hidden' },
  assessProgressFill: { height: '100%', backgroundColor: Colors.accent.primary, borderRadius: 999 },
  assessCategoryBadge: { alignSelf: 'flex-start', backgroundColor: Colors.bg.elevated, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, marginBottom: 16 },
  assessCategoryText: { fontSize: 11, fontWeight: '600', color: Colors.text.secondary },
  assessQuestion: { fontSize: 17, fontWeight: '600', color: Colors.text.primary, lineHeight: 24, marginBottom: 8 },
  assessQuestionUrdu: { fontSize: 14, color: Colors.text.secondary, lineHeight: 20, marginBottom: 24, fontStyle: 'italic' },
  assessOptions: { gap: 10, marginBottom: 24 },
  assessOptionBtn: { backgroundColor: Colors.bg.card, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: Colors.border },
  assessOptionText: { fontSize: 15, color: Colors.text.primary, lineHeight: 20 },
  assessOptionUrdu: { fontSize: 13, color: Colors.text.muted, marginTop: 4, fontStyle: 'italic' },
  assessNextBtn: { backgroundColor: Colors.accent.primary, paddingVertical: 15, borderRadius: 12, alignItems: 'center' },
  assessNextText: { fontSize: 16, fontWeight: '700', color: Colors.text.inverse },
  // Assessment result
  assessmentResultWrap: { alignItems: 'center', paddingTop: 48 },
  assessmentResultIcon: { width: 64, height: 64, borderRadius: 16, backgroundColor: Colors.bg.card, alignItems: 'center', justifyContent: 'center', marginBottom: 16, ...Shadow.card },
  assessmentResultTitle: { fontSize: 24, fontWeight: '700', color: Colors.text.primary, marginBottom: 16 },
  assessmentScore: { fontSize: 48, fontWeight: '800', color: Colors.text.primary, marginBottom: 8 },
  assessmentCorrect: { fontSize: 14, color: Colors.text.secondary, marginBottom: 24 },
  improvementCard: { borderRadius: 12, padding: 16, borderWidth: 1, marginBottom: 32, width: '100%', alignItems: 'center' },
  improvementLabel: { fontSize: 12, color: Colors.text.muted, marginBottom: 4 },
  improvementValue: { fontSize: 18, fontWeight: '700' },
});