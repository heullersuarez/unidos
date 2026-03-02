import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import { StorageService } from '@/utils/storage';
import { Quiz } from '@/types';
import { Skeleton, SkeletonCard } from '@/components/Skeleton';

export default function QuizScreen() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ visible: boolean; quizId: string | null }>({ visible: false, quizId: null });
  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadQuizzes();
  }, []);

  useEffect(() => {
    setIsLoading(false);
  }, [quizzes]);

  const loadQuizzes = async () => {
    const data = await StorageService.getQuizzes();
    setQuizzes(data);
  };

  const handleDelete = async (quizId: string) => {
    setLoading(true);
    const updatedQuizzes = quizzes.filter(q => q.id !== quizId);
    await StorageService.setQuizzes(updatedQuizzes);
    await loadQuizzes();
    setDeleteDialog({ visible: false, quizId: null });
    setLoading(false);
  };

  const handleActivate = async (quizId: string) => {
    setLoading(true);
    await StorageService.setActiveQuiz(quizId);
    await loadQuizzes();
    setLoading(false);
  };

  const toggleExpand = (quizId: string) => {
    setExpandedId(expandedId === quizId ? null : quizId);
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
            Quiz
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          {isLoading ? (
            <View style={{ gap: 12 }}>
              {[...Array(3)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </View>
          ) : quizzes.length === 0 ? (
            <Card>
              <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>
                Nenhum quiz cadastrado. Adicione o primeiro!
              </Text>
            </Card>
          ) : (
            quizzes.map((quiz) => (
              <Card key={quiz.id} style={{ marginBottom: 12 }}>
                <TouchableOpacity
                  onPress={() => toggleExpand(quiz.id)}
                  activeOpacity={0.7}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '600',
                        color: Colors.text,
                        marginBottom: 4,
                      }}>
                        {quiz.question}
                      </Text>
                      {quiz.isActive && (
                        <View style={{
                          backgroundColor: Colors.success,
                          paddingHorizontal: 8,
                          paddingVertical: 4,
                          borderRadius: 6,
                          alignSelf: 'flex-start',
                          marginTop: 4,
                        }}>
                          <Text style={{ color: Colors.background, fontSize: 12, fontWeight: '600' }}>
                            ATIVO
                          </Text>
                        </View>
                      )}
                    </View>
                    <Ionicons
                      name={expandedId === quiz.id ? 'chevron-up' : 'chevron-down'}
                      size={24}
                      color={Colors.textSecondary}
                    />
                  </View>
                </TouchableOpacity>

                {expandedId === quiz.id && (
                  <View style={{ marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: Colors.border }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: Colors.text,
                      marginBottom: 8,
                    }}>
                      Opções:
                    </Text>
                    {quiz.options.map((option, idx) => (
                      <View key={idx} style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginBottom: 6,
                        backgroundColor: option === quiz.correctAnswer ? Colors.success + '20' : Colors.surface,
                        padding: 8,
                        borderRadius: 8,
                      }}>
                        <Text style={{
                          fontSize: 14,
                          color: Colors.text,
                          flex: 1,
                        }}>
                          {option}
                        </Text>
                        {option === quiz.correctAnswer && (
                          <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                        )}
                      </View>
                    ))}
                    
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
                      {!quiz.isActive && (
                        <TouchableOpacity
                          onPress={() => handleActivate(quiz.id)}
                          disabled={loading}
                          style={{
                            flex: 1,
                            backgroundColor: Colors.primary,
                            borderRadius: 8,
                            paddingVertical: 10,
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ color: Colors.background, fontWeight: '600' }}>
                            Ativar
                          </Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        onPress={() => setDeleteDialog({ visible: true, quizId: quiz.id })}
                        disabled={loading}
                        style={{
                          flex: quiz.isActive ? 1 : 0.5,
                          backgroundColor: Colors.error,
                          borderRadius: 8,
                          paddingVertical: 10,
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ color: Colors.background, fontWeight: '600' }}>
                          Excluir
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </Card>
            ))
          )}
        </ScrollView>

        {/* Botão flutuante para adicionar quiz */}
        <TouchableOpacity
          onPress={() => router.push('/add-quiz')}
          style={{
            position: 'absolute',
            bottom: 90,
            right: 24,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: Colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
          }}
        >
          <Ionicons name="add" size={28} color={Colors.background} />
        </TouchableOpacity>

        <Dialog
          visible={deleteDialog.visible}
          title="Excluir quiz"
          message="Tem certeza que deseja excluir este quiz?"
          variant="destructive"
          confirmText="Excluir"
          cancelText="Cancelar"
          onConfirm={() => deleteDialog.quizId && handleDelete(deleteDialog.quizId)}
          onCancel={() => setDeleteDialog({ visible: false, quizId: null })}
        />
      </View>
    </>
  );
}
