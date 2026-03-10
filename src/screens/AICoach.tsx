/**
 * AI Coach: chat with fitness/nutrition coach. Firestore-backed history, OpenAI responses.
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useAICoach } from '../hooks/useAICoach';
import Card from '../components/Card';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorView from '../components/ErrorView';
import EmptyState from '../components/EmptyState';
import PrimaryButton from '../components/PrimaryButton';
import { colors, spacing, typography } from '../theme/theme';

const SUGGESTED_PROMPTS = [
  'What should I eat today?',
  'Suggest a fat loss workout',
  'How many calories should I consume?',
  'Give me a high protein meal plan',
];

export default function AICoachScreen() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const {
    messages,
    isLoading,
    isSending,
    error,
    loadMessages,
    sendMessage,
    clearError,
    isConfigured,
  } = useAICoach(uid);

  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isSending || !uid) return;
    setInput('');
    await sendMessage(text);
  };

  const handleSuggested = (text: string) => {
    setInput(text);
  };

  if (!uid) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>AI Fitness Coach</Text>
        <EmptyState message="Sign in to chat with your AI coach." />
      </View>
    );
  }

  if (!isConfigured) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>AI Fitness Coach</Text>
        <EmptyState
          message="AI Coach is not configured."
          subMessage="Add EXPO_PUBLIC_OPENAI_API_KEY to .env to use chat."
        />
      </View>
    );
  }

  if (isLoading && messages.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>AI Fitness Coach</Text>
        <LoadingSpinner />
      </View>
    );
  }

  if (error && messages.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>AI Fitness Coach</Text>
        <ErrorView message={error} onRetry={loadMessages} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      <Text style={styles.title}>AI Fitness Coach</Text>

      {error ? (
        <Pressable style={styles.errorBanner} onPress={clearError}>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.errorDismiss}>Tap to dismiss</Text>
        </Pressable>
      ) : null}

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {messages.length === 0 ? (
          <>
            <Text style={styles.promptLabel}>Suggested prompts</Text>
            {SUGGESTED_PROMPTS.map((prompt) => (
              <Pressable
                key={prompt}
                style={styles.promptChip}
                onPress={() => handleSuggested(prompt)}
              >
                <Text style={styles.promptChipText}>{prompt}</Text>
              </Pressable>
            ))}
          </>
        ) : (
          messages.map((msg) => (
            <View
              key={msg.id}
              style={[
                styles.bubbleWrap,
                msg.role === 'user' ? styles.bubbleWrapUser : styles.bubbleWrapAssistant,
              ]}
            >
              <View
                style={[
                  styles.bubble,
                  msg.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant,
                ]}
              >
                <Text style={msg.role === 'user' ? styles.bubbleTextUser : styles.bubbleTextAssistant}>
                  {msg.content}
                </Text>
              </View>
            </View>
          ))
        )}
        {isSending && (
          <View style={[styles.bubbleWrap, styles.bubbleWrapAssistant]}>
            <View style={styles.bubbleAssistant}>
              <Text style={styles.bubbleTextAssistant}>Thinking...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Ask about fitness, meals, workouts..."
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={2000}
          editable={!isSending}
        />
        <Pressable
          style={[styles.sendBtn, (!input.trim() || isSending) && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!input.trim() || isSending}
        >
          <Text style={styles.sendBtnText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.sm, paddingHorizontal: spacing.lg },
  errorBanner: {
    backgroundColor: colors.card,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.sm,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  errorText: { ...typography.body, color: colors.textPrimary },
  errorDismiss: { ...typography.body, fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.md },
  promptLabel: { ...typography.h3, color: colors.accent, marginBottom: spacing.sm },
  promptChip: {
    backgroundColor: colors.card,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  promptChipText: { ...typography.body, color: colors.textPrimary },
  bubbleWrap: { marginBottom: spacing.sm },
  bubbleWrapUser: { alignItems: 'flex-end' },
  bubbleWrapAssistant: { alignItems: 'flex-start' },
  bubble: {
    maxWidth: '85%',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
  },
  bubbleUser: { backgroundColor: colors.accent },
  bubbleAssistant: { backgroundColor: colors.card },
  bubbleTextUser: { ...typography.body, color: colors.background },
  bubbleTextAssistant: { ...typography.body, color: colors.textPrimary },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.sm,
    paddingBottom: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    color: colors.textPrimary,
    borderRadius: 8,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    maxHeight: 100,
    fontSize: 16,
    marginRight: spacing.sm,
  },
  sendBtn: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.5 },
  sendBtnText: { ...typography.body, color: colors.background, fontWeight: '600' },
});
