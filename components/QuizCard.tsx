import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiClient } from '@/utils/api';
import { Quiz } from '@/types';

export default function QuizCard() {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [resultVisible, setResultVisible] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isAnswered, setIsAnswered] = useState(false);

  useEffect(() => {
    loadActiveQuiz();
  }, []);

  const loadActiveQuiz = async () => {
    try {
      const activeQuiz = await ApiClient.get<any>('/quizzes/active');
      if (activeQuiz && activeQuiz.id) {
        const answeredRaw = await AsyncStorage.getItem('@unidos_app:answered_quizzes');
        const answered: string[] = answeredRaw ? JSON.parse(answeredRaw) : [];
        const isAnsweredAlready = answered.includes(activeQuiz.id);
        setIsAnswered(isAnsweredAlready);
        if (!isAnsweredAlready) {
          setQuiz(activeQuiz);
        }
      }
    } catch {
      // No active quiz or network error — show nothing
    }
  };

  if (!quiz || isAnswered) {
    return null;
  }

  return (
    <>
      <Card style={{ marginHorizontal: 16, marginTop: 16 }}>
        <Text style={{
          fontSize: 18,
          color: Colors.text,
          marginBottom: 12,
        }}>
          Quiz
        </Text>
        <Text style={{
          fontSize: 20,
          color: Colors.text,
          fontWeight: '700',
          marginBottom: 16,
        }}>
          {quiz.question}
        </Text>
        <View style={{
          gap: 12,
        }}>
          {quiz.options.map((label, idx) => (
            <TouchableOpacity
              key={label}
              activeOpacity={0.8}
              style={{
                width: '100%',
                backgroundColor: selectedOption === idx ? Colors.primary : Colors.surface,
                borderColor: selectedOption === idx ? Colors.primary : Colors.border,
                borderWidth: 1,
                borderRadius: 12,
                paddingVertical: 14,
                paddingHorizontal: 12,
              }}
              onPress={() => {
                setSelectedOption(idx);
                setErrorMessage('');
              }}
            >
              <Text style={{
                color: selectedOption === idx ? Colors.background : Colors.text,
                fontSize: 15,
                fontWeight: '600',
                textAlign: 'center',
              }}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {errorMessage ? (
          <Text style={{
            marginTop: 16,
            color: Colors.error,
            fontSize: 14,
            textAlign: 'center',
          }}>
            {errorMessage}
          </Text>
        ) : null}
        <View style={{ height: errorMessage ? 8 : 30 }}></View>
        <TouchableOpacity
          onPress={() => {
            if (selectedOption === null) {
              setErrorMessage('Por favor, selecione uma opção antes de confirmar.');
            } else {
              setErrorMessage('');
              setConfirmVisible(true);
            }
          }}
          activeOpacity={0.85}
          style={{
            backgroundColor: Colors.primary,
            borderRadius: 12,
            paddingVertical: 12,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: Colors.background, fontWeight: '700' }}>Confirmar resposta</Text>
        </TouchableOpacity>
      </Card>
      
      {/* Confirmation Dialog */}
      <Dialog
        visible={confirmVisible}
        title={"Confirmar resposta"}
        message={selectedOption === null ? 'Selecione uma opção.' : 'Deseja confirmar sua resposta?'}
        variant={'info'}
        confirmText={'Confirmar'}
        cancelText={'Cancelar'}
        onCancel={() => setConfirmVisible(false)}
        onConfirm={async () => {
          setConfirmVisible(false);
          if (selectedOption !== null && quiz) {
            const correct = quiz.options[selectedOption] === quiz.correctAnswer;
            setIsCorrect(correct);
            setResultVisible(true);
            // Marcar quiz como respondido
            const answeredRaw = await AsyncStorage.getItem('@unidos_app:answered_quizzes');
            const answered: string[] = answeredRaw ? JSON.parse(answeredRaw) : [];
            if (!answered.includes(quiz.id)) {
              answered.push(quiz.id);
              await AsyncStorage.setItem('@unidos_app:answered_quizzes', JSON.stringify(answered));
            }
            setIsAnswered(true);
          }
        }}
      />
      
      {/* Result Dialog */}
      <Dialog
        visible={resultVisible}
        title={isCorrect ? 'Parabéns!' : 'Resposta incorreta'}
        message={isCorrect ? 'Você acertou! 🎉' : 'Tente novamente na próxima.'}
        variant={isCorrect ? 'success' : 'warning'}
        singleButton
        confirmText={'OK'}
        onConfirm={() => setResultVisible(false)}
      />
    </>
  );
}
