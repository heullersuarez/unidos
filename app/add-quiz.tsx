import React, { useState, useRef } from 'react';
import { ScrollView, View, Text, TouchableOpacity, TextInput, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import { ApiClient } from '@/utils/api';
import { Quiz } from '@/types';

export default function AddQuizScreen() {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctAnswerIndex, setCorrectAnswerIndex] = useState<number | null>(null);
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message: string; variant: 'success' | 'warning' }>({ visible: false, title: '', message: '', variant: 'success' });
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successOpacity = useRef(new Animated.Value(0)).current;

  const showSuccess = (message: string, onDone?: () => void) => {
    setSuccessMessage(message);
    successOpacity.setValue(1);
    Animated.sequence([
      Animated.delay(1500),
      Animated.timing(successOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => { setSuccessMessage(null); onDone?.(); });
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSave = async () => {
    // Validation
    if (!question.trim()) {
      setDialog({
        visible: true,
        title: 'Erro',
        message: 'Por favor, insira a pergunta.',
        variant: 'warning',
      });
      return;
    }

    if (options.some(opt => !opt.trim())) {
      setDialog({
        visible: true,
        title: 'Erro',
        message: 'Por favor, preencha todas as 4 opções.',
        variant: 'warning',
      });
      return;
    }

    if (correctAnswerIndex === null) {
      setDialog({
        visible: true,
        title: 'Erro',
        message: 'Por favor, selecione a resposta correta.',
        variant: 'warning',
      });
      return;
    }

    setLoading(true);

    try {
      await ApiClient.post('/quizzes', {
        question: question.trim(),
        options: options.map(opt => opt.trim()),
        correctAnswer: options[correctAnswerIndex!].trim(),
        isActive: false,
      });

      router.replace({ pathname: '/quiz', params: { success: 'Quiz adicionado com sucesso!' } });

      // Clear form
      setQuestion('');
      setOptions(['', '', '', '']);
      setCorrectAnswerIndex(null);
    } catch (error) {
      setDialog({
        visible: true,
        title: 'Erro',
        message: 'Não foi possível adicionar o quiz.',
        variant: 'warning',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <View style={{
          paddingTop: 60,
          paddingHorizontal: 16,
          paddingBottom: 16,
          backgroundColor: Colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={{
            fontSize: 20,
            fontWeight: 'bold',
            color: Colors.text,
          }}>
            Adicionar quiz
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: Colors.text,
              marginBottom: 8,
            }}>
              Pergunta
            </Text>
            <TextInput
              value={question}
              onChangeText={setQuestion}
              placeholder="Digite a pergunta do quiz..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
              style={{
                backgroundColor: Colors.surface,
                borderColor: Colors.border,
                borderWidth: 1,
                borderRadius: 8,
                padding: 12,
                color: Colors.text,
                fontSize: 15,
                minHeight: 80,
                textAlignVertical: 'top',
              }}
            />
          </Card>

          <Card style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: Colors.text,
              marginBottom: 12,
            }}>
              Opções de resposta
            </Text>
            {options.map((option, index) => (
              <View key={index} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                  <Text style={{
                    fontSize: 14,
                    color: Colors.textSecondary,
                    marginRight: 8,
                  }}>
                    Opção {index + 1}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setCorrectAnswerIndex(index)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <Ionicons
                      name={correctAnswerIndex === index ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={correctAnswerIndex === index ? Colors.success : Colors.textMuted}
                    />
                    <Text style={{
                      fontSize: 12,
                      color: correctAnswerIndex === index ? Colors.success : Colors.textMuted,
                      marginLeft: 4,
                    }}>
                      Resposta correta
                    </Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  value={option}
                  onChangeText={(value) => updateOption(index, value)}
                  placeholder={`Digite a opção ${index + 1}...`}
                  placeholderTextColor={Colors.textMuted}
                  style={{
                    backgroundColor: Colors.surface,
                    borderColor: correctAnswerIndex === index ? Colors.success : Colors.border,
                    borderWidth: 1,
                    borderRadius: 8,
                    padding: 12,
                    color: Colors.text,
                    fontSize: 15,
                  }}
                />
              </View>
            ))}
          </Card>

          <TouchableOpacity
            onPress={handleSave}
            disabled={loading}
            style={{
              backgroundColor: Colors.primary,
              borderRadius: 12,
              paddingVertical: 14,
              alignItems: 'center',
              opacity: loading ? 0.5 : 1,
            }}
          >
            <Text style={{ color: Colors.background, fontSize: 16, fontWeight: '700' }}>
              {loading ? 'Salvando...' : 'Adicionar quiz'}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <Dialog
          visible={dialog.visible}
          title={dialog.title}
          message={dialog.message}
          variant={dialog.variant}
          singleButton
          confirmText="OK"
          onConfirm={() => {
            setDialog({ visible: false, title: '', message: '', variant: 'success' });
          }}
        />

        {/* Success Toast */}
        {successMessage && (
          <Animated.View
            style={{
              position: 'absolute',
              bottom: 32,
              left: 16,
              right: 16,
              backgroundColor: '#22c55e',
              borderRadius: 12,
              paddingVertical: 14,
              paddingHorizontal: 20,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              opacity: successOpacity,
            }}
          >
            <Ionicons name="checkmark-circle" size={22} color="#fff" />
            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600', flex: 1 }}>{successMessage}</Text>
          </Animated.View>
        )}
      </View>
    </>
  );
}
