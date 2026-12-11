import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View, Vibration } from 'react-native';
import { useGameAudio } from '../../hooks/useGameAudio';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { activateLifeline, answerQuestion, clearGameError, clearLifelineResult, stopGame, timeoutCurrentGame } from '../../redux/slices/gameSlice';
import PrizeLadder from '../../components/PrizeLadder';
import QuestionOption from '../../components/QuestionOption';
import LifelineButton from '../../components/LifelineButton';
import { shuffleOptions } from '../../utils/shuffleAnswers';

export default function GameScreen({ navigation }) {
  const [lifelineDisplay, setLifelineDisplay] = useState(null);
  const dispatch = useDispatch();
  const { game, currentQuestion, currentLevel, currentPrize, lifelines, removedOptions, answerResult, answering, timingOut, lifelineLoading, error } = useSelector((state) => state.game);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [lastAnswerMap, setLastAnswerMap] = useState(null);
  const [selectedOriginal, setSelectedOriginal] = useState(null);
  const [feedbackQuestionId, setFeedbackQuestionId] = useState(null);
  const [displayOverride, setDisplayOverride] = useState(null);
  const questionSnapshot = useRef(null);
  const transitionTimer = useRef(null);
  const resultNavigationTimer = useRef(null);
  const { enabled: soundEnabled, ready: soundReady, toggle: toggleSound, play: playSound } = useGameAudio();
  const handledAnswer = useRef(null);
  const soundedAnswer = useRef(null);
  // The question ID is the lifecycle key: re-renders never reshuffle the same question.
  const shuffledOptions = useMemo(() => shuffleOptions(currentQuestion?.options), [currentQuestion?.id]);
  const originalToDisplay = useMemo(
    () => Object.fromEntries(shuffledOptions.map(({ letter, originalLetter }) => [originalLetter, letter])),
    [shuffledOptions],
  );
  const busy = answering || timingOut || lifelineLoading || timeRemaining === 0 || Boolean(displayOverride) || Boolean(answerResult?.gameOver);
  const isPractice = game?.game_mode === 'practice';

  const confirmStop = useCallback(() => {
    if (busy) {
      Alert.alert('Đang xử lý', 'Hãy chờ câu trả lời hiện tại hoàn tất rồi thử lại.');
      return;
    }
    Alert.alert('Dừng cuộc chơi?', 'Bạn có chắc muốn dừng cuộc chơi?', [
      { text: 'Tiếp tục chơi', style: 'cancel' },
      { text: 'Dừng chơi', style: 'destructive', onPress: () => dispatch(stopGame()) },
    ]);
  }, [busy, dispatch]);

  useEffect(() => navigation.addListener('beforeRemove', (event) => {
    if (game?.status !== 'playing') return;
    event.preventDefault();
    confirmStop();
  }), [confirmStop, game?.status, navigation]);

  useEffect(() => {
    if (!answerResult || handledAnswer.current === answerResult) return;
    handledAnswer.current = answerResult;
    if (answerResult.isCorrect === true) Vibration.vibrate(35);
    else if (answerResult.isCorrect === false) Vibration.vibrate(110);
    if (answerResult.gameOver) {
      if (resultNavigationTimer.current) clearTimeout(resultNavigationTimer.current);
      resultNavigationTimer.current = setTimeout(() => {
        navigation.replace('Result', { answerMap: lastAnswerMap });
        resultNavigationTimer.current = null;
      }, 850);
    }
  }, [answerResult, navigation, lastAnswerMap]);

  useEffect(() => {
    if (!soundReady || !answerResult || soundedAnswer.current === answerResult) return;
    // Mark this result once even when muted, so enabling sound later does not
    // unexpectedly play an old answer effect.
    soundedAnswer.current = answerResult;
    if (!soundEnabled) return;
    // A final incorrect answer is handled only by ResultScreen's game-over cue.
    // Do not play the ordinary "wrong" cue and then a second loss cue.
    if (answerResult.gameOver) return;
    playSound(answerResult.isCorrect ? 'correct' : 'wrong');
  }, [answerResult, soundReady, soundEnabled, playSound]);

  useEffect(() => {
    setTimeRemaining(60);
  }, [currentQuestion?.id]);

  useLayoutEffect(() => {
    const previous = questionSnapshot.current;
    if (!currentQuestion) {
      if (previous && answerResult?.gameOver) {
        setDisplayOverride({ ...previous, answerResult });
        if (transitionTimer.current) clearTimeout(transitionTimer.current);
        transitionTimer.current = setTimeout(() => {
          setDisplayOverride(null);
          transitionTimer.current = null;
        }, 850);
      }
      return;
    }
    const snapshot = {
      question: currentQuestion,
      options: shuffledOptions,
      originalToDisplay,
      level: currentLevel,
      prize: currentPrize,
      timeRemaining,
      removedOptions: [...removedOptions],
      selectedOriginal,
    };
    if (previous && previous.question.id !== currentQuestion.id && answerResult) {
      setDisplayOverride({ ...previous, answerResult });
      if (transitionTimer.current) clearTimeout(transitionTimer.current);
      transitionTimer.current = setTimeout(() => {
        setDisplayOverride(null);
        transitionTimer.current = null;
      }, 850);
    }
    questionSnapshot.current = snapshot;
  }, [currentQuestion, currentQuestion?.id, shuffledOptions, originalToDisplay, currentLevel, currentPrize, timeRemaining, removedOptions, selectedOriginal, answerResult]);

  useEffect(() => () => {
    if (transitionTimer.current) clearTimeout(transitionTimer.current);
    if (resultNavigationTimer.current) clearTimeout(resultNavigationTimer.current);
  }, []);

  useEffect(() => {
    if (!currentQuestion?.id || game?.status !== 'playing') return undefined;
    const questionStartedAt = Number(currentQuestion.questionStartedAtMs) || Date.now();
    let timeoutRequestPending = false;
    let retryTimeoutAt = 0;
    const updateTimer = () => {
      const remaining = Math.max(60 - Math.floor((Date.now() - questionStartedAt) / 1000), 0);
      setTimeRemaining(remaining);
      if (remaining === 0 && !timeoutRequestPending && Date.now() >= retryTimeoutAt) {
        timeoutRequestPending = true;
        dispatch(timeoutCurrentGame({ expectedLevel: currentLevel })).unwrap().catch(() => {
          timeoutRequestPending = false;
          retryTimeoutAt = Date.now() + 5000;
        });
      }
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [currentQuestion?.id, currentLevel, game?.status, dispatch]);

  const answer = (originalLetter) => {
    if (busy) return;
    dispatch(clearGameError());
    setLastAnswerMap(originalToDisplay);
    setSelectedOriginal(originalLetter);
    setFeedbackQuestionId(currentQuestion.id);
    dispatch(answerQuestion(originalLetter));
  };

  const activate = async (kind) => {
    dispatch(clearGameError());
    try {
      const result = await dispatch(activateLifeline(kind)).unwrap();
      dispatch(clearLifelineResult());
      setLifelineDisplay({ kind, result: result.result });
    } catch (_) {
      // The API error is shown in the game screen.
    }
  };

  const activeQuestion = currentQuestion || displayOverride?.question;
  if (!activeQuestion) {
    return <SafeAreaView style={styles.safe}><View style={styles.center}><ActivityIndicator size="large" color="#176B5B" /><Text style={styles.body}>Đang tải câu hỏi…</Text></View></SafeAreaView>;
  }

  const displayQuestion = displayOverride?.question || activeQuestion;
  const displayOptions = displayOverride?.options || shuffledOptions;
  const displayLevel = displayOverride?.level ?? currentLevel;
  const displayPrize = displayOverride?.prize ?? currentPrize;
  const displayTimeRemaining = displayOverride?.timeRemaining ?? timeRemaining;
  const displayRemovedOptions = displayOverride?.removedOptions || removedOptions;
  const displaySelectedOriginal = displayOverride?.selectedOriginal ?? selectedOriginal;
  const feedbackResult = displayOverride?.answerResult || (feedbackQuestionId === activeQuestion.id ? answerResult : null);
  const feedbackAnswerMap = displayOverride?.originalToDisplay || lastAnswerMap;
  const correctAnswerLabel = feedbackAnswerMap?.[feedbackResult?.correctAnswer] || feedbackResult?.correctAnswer;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.topline}>
          <View>
            <Text style={styles.eyebrow}>{isPractice ? `LUYỆN TẬP ${displayLevel} / ${game.total_questions || game.totalQuestions || 10}` : `CÂU HỎI ${displayLevel} / 15`}</Text>
            {!isPractice ? <Text style={styles.prize}>{Number(displayPrize).toLocaleString('vi-VN')} ₫</Text> : <Text style={styles.prize}>Độ khó: {displayQuestion.difficulty}</Text>}
          </View>
          <View style={styles.topActions}>
            <View style={[styles.timerBadge, displayTimeRemaining <= 10 && styles.timerUrgent]}>
              <Text style={[styles.timerText, displayTimeRemaining <= 10 && styles.timerTextUrgent]}>◷  {displayTimeRemaining}s</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'} onPress={toggleSound} disabled={!soundReady} style={styles.soundToggle}>
              <Text style={styles.soundToggleText}>{!soundReady ? 'Âm thanh: …' : soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.timerTrack}><View style={[styles.timerProgress, displayTimeRemaining <= 10 && styles.timerProgressUrgent, { width: `${(displayTimeRemaining / 60) * 100}%` }]} /></View>
        {!isPractice ? <PrizeLadder currentLevel={displayLevel} /> : null}
        <View style={styles.questionCard}><Text style={styles.question}>{displayQuestion.text}</Text></View>
        {feedbackResult?.isCorrect && !feedbackResult?.gameOver ? <View accessibilityRole="alert" style={styles.success}><Text style={styles.successText}>✓  Chính xác! Bạn đã lên câu {Number(displayLevel) + 1}.</Text>{feedbackResult.explanation ? <Text style={styles.successText}>{feedbackResult.explanation}</Text> : null}</View> : null}
        {isPractice && feedbackResult && !feedbackResult.isCorrect && !feedbackResult.gameOver ? <View accessibilityRole="alert" style={styles.feedbackWrong}><Text style={styles.feedbackWrongText}>Đáp án đúng: {correctAnswerLabel}</Text>{feedbackResult.explanation ? <Text style={styles.feedbackWrongText}>{feedbackResult.explanation}</Text> : null}</View> : null}
        <View style={styles.options}>
          {displayOptions.map(({ letter, originalLetter, text }) => (
            <QuestionOption
              key={`${displayQuestion.id}-${originalLetter}`}
              letter={letter}
              text={text}
              removed={displayRemovedOptions.includes(originalLetter)}
              disabled={busy}
              status={feedbackResult && !answering
                ? originalLetter === displaySelectedOriginal
                  ? feedbackResult.isCorrect ? 'correct' : 'wrong'
                  : !feedbackResult.isCorrect && originalLetter === feedbackResult.correctAnswer ? 'correct' : undefined
                : undefined}
              onPress={() => answer(originalLetter)}
            />
          ))}
        </View>
        {answering ? <View style={styles.inlineLoading}><ActivityIndicator color="#176B5B" /><Text style={styles.body}>Đang kiểm tra đáp án…</Text></View> : timingOut ? <View style={styles.inlineLoading}><ActivityIndicator color="#B63838" /><Text style={styles.body}>Hết giờ. Đang lưu kết quả…</Text></View> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {!isPractice ? <Text style={styles.lifelineHeading}>QUYỀN TRỢ GIÚP</Text> : null}
        <View style={styles.lifelines}>
          {[
            ['fifty-fifty', '50:50'], ['audience', 'Khán giả'], ['phone', 'Gọi điện'],
          ].map(([kind, label]) => !isPractice ? <LifelineButton key={kind} title={label} used={lifelines[kind]} disabled={busy} onPress={() => activate(kind)} /> : null)}
        </View>
        <Pressable accessibilityRole="button" disabled={busy} onPress={confirmStop} style={styles.stop}><Text style={styles.stopText}>DỪNG CHƠI</Text></Pressable>
      </ScrollView>
      <Modal transparent visible={Boolean(lifelineDisplay)} animationType="fade" onRequestClose={() => setLifelineDisplay(null)}>
        <View style={styles.modalShade}><View style={styles.modalCard}>
          <Pressable accessibilityRole="button" onPress={() => setLifelineDisplay(null)} style={styles.modalClose}><Text style={styles.modalCloseText}>Đóng</Text></Pressable>
          <Text style={styles.modalTitle}>{lifelineDisplay?.kind === 'audience' ? 'Ý kiến khán giả' : lifelineDisplay?.kind === 'phone' ? 'Gọi điện thoại' : '50:50'}</Text>
          {lifelineDisplay?.kind === 'audience' ? shuffledOptions.map(({ letter, originalLetter }) => {
            const value = Number(lifelineDisplay.result.percentages?.[originalLetter] || 0);
            return <View key={originalLetter} style={styles.barRow}><Text style={styles.barLetter}>{letter}</Text><View style={styles.barTrack}><View style={[styles.barFill, { width: `${value}%` }]} /></View><Text style={styles.barValue}>{value}%</Text></View>;
          }) : <Text style={styles.modalBody}>{lifelineDisplay?.kind === 'phone' ? lifelineDisplay.result.advice : `Đã loại đáp án ${(lifelineDisplay?.result.removedOptions || []).map((original) => originalToDisplay[original] || original).join(' và ')}.`}</Text>}
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F4' },
  content: { padding: 20, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  topline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  eyebrow: { color: '#176B5B', fontSize: 12, fontWeight: '700', letterSpacing: 1.1 },
  prize: { color: '#14251F', fontSize: 22, fontWeight: '700', marginTop: 8 },
  timerBadge: { minWidth: 68, minHeight: 40, paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#E2EFE8', alignItems: 'center', justifyContent: 'center' },
  timerUrgent: { backgroundColor: '#FBE6E4' },
  timerText: { color: '#176B5B', fontSize: 14, fontWeight: '700' },
  timerTextUrgent: { color: '#B63838' },
  topActions: { alignItems: 'flex-end', gap: 6 },
  soundToggle: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 4 },
  soundToggleText: { color: '#66736D', fontSize: 11, fontWeight: '700' },
  timerTrack: { height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: '#E2E9E4', marginTop: -12, marginBottom: 16 },
  timerProgress: { height: '100%', backgroundColor: '#176B5B' },
  timerProgressUrgent: { backgroundColor: '#B63838' },
  questionCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 22, minHeight: 132, justifyContent: 'center', borderWidth: 1, borderColor: '#E7ECE8' },
  question: { color: '#14251F', fontSize: 21, fontWeight: '700', lineHeight: 29 },
  options: { gap: 12, marginTop: 20 },
  inlineLoading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  body: { color: '#66736D', fontSize: 12 },
  error: { color: '#B63838', fontSize: 13, marginTop: 12 },
  lifelineHeading: { color: '#77847D', fontSize: 12, fontWeight: '700', letterSpacing: 1, marginTop: 24, marginBottom: 12 },
  lifelines: { flexDirection: 'row', gap: 8 },
  stop: { minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: '#D8DFDA', alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  stopText: { color: '#52645B', fontSize: 12, fontWeight: '700' },
  success: { backgroundColor: '#DFF1E7', padding: 12, borderRadius: 14, marginTop: 12 },
  successText: { color: '#176B5B', fontSize: 12, fontWeight: '700' },
  feedbackWrong: { backgroundColor: '#FBE6E4', padding: 12, borderRadius: 14, marginTop: 12 },
  feedbackWrongText: { color: '#A52F2F', fontSize: 12, fontWeight: '700' },
  modalShade: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(12, 29, 22, 0.45)', padding: 24 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 24 },
  modalClose: { alignSelf: 'flex-end', minHeight: 40, justifyContent: 'center', paddingHorizontal: 8 },
  modalCloseText: { color: '#176B5B', fontWeight: '700' },
  modalTitle: { color: '#14251F', fontSize: 22, fontWeight: '700', marginBottom: 20 },
  modalBody: { color: '#52645B', fontSize: 16, lineHeight: 24 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  barLetter: { width: 20, color: '#52645B', fontWeight: '700' },
  barTrack: { flex: 1, height: 16, borderRadius: 8, backgroundColor: '#E7ECE8', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 8, backgroundColor: '#176B5B' },
  barValue: { width: 40, textAlign: 'right', color: '#25362F', fontSize: 12, fontWeight: '700' },
});
