import React, { useEffect, useState, useRef } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Animated } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import Colors from '@/constants/Colors';
import Card from '@/components/ui/Card';
import Dialog from '@/components/ui/Dialog';
import { ApiClient, ApiError } from '@/utils/api';
import { Quiz } from '@/types';
import { SkeletonCard } from '@/components/Skeleton';

type QuizTab = 'created' | 'finalized' | 'deleted';

export default function QuizScreen() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ visible: boolean; quizId: string | null }>({ visible: false, quizId: null });
  const [finalizeDialog, setFinalizeDialog] = useState<{ visible: boolean; quizId: string | null }>({ visible: false, quizId: null });
  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [tab, setTab] = useState<QuizTab>('created');
  const [errorDialog, setErrorDialog] = useState<{ visible: boolean; message: string }>({ visible: false, message: '' });
  const params = useLocalSearchParams<{ success?: string }>();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const successOpacity = useRef(new Animated.Value(0)).current;

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    successOpacity.setValue(1);
    Animated.sequence([
      Animated.delay(1500),
      Animated.timing(successOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => setSuccessMessage(null));
  };

  useEffect(() => { if (params.success) showSuccess(params.success); }, [params.success]);

  useEffect(() => {
    loadQuizzes();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadQuizzes();
    }, []),
  );

  useEffect(() => {
    setIsLoading(false);
  }, [quizzes]);

  const loadQuizzes = async () => {
    const data = await ApiClient.get<Quiz[]>('/quizzes');
    setQuizzes(data);
  };

  const handleDelete = async (quizId: string) => {
    try {
      setLoading(true);
      await ApiClient.del(`/quizzes/${quizId}`);
      await loadQuizzes();
      setDeleteDialog({ visible: false, quizId: null });
      setExpandedId(null);
    } catch {
      setErrorDialog({
        visible: true,
        message: 'Não foi possível excluir o quiz. Tente novamente.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (quizId: string) => {
    try {
      setLoading(true);
      await ApiClient.patch(`/quizzes/${quizId}/activate`, {});
      await loadQuizzes();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrorDialog({
          visible: true,
          message: 'Este quiz já foi ativado anteriormente e não pode ser reativado.',
        });
      } else {
        setErrorDialog({
          visible: true,
          message: 'Não foi possível ativar o quiz. Tente novamente.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFinalize = async (quizId: string) => {
    try {
      setLoading(true);
      await ApiClient.patch(`/quizzes/${quizId}/finalize`, {});
      await loadQuizzes();
      setExpandedId(null);
    } catch (_err) {
      setErrorDialog({
        visible: true,
        message: 'Não foi possível finalizar o quiz. Tente novamente.',
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (quizId: string) => {
    setExpandedId(expandedId === quizId ? null : quizId);
  };

  const renderInteractionInfo = (quiz: Quiz) => {
    const total = quiz.totalInteractions ?? 0;
    const correct = quiz.correctInteractions ?? 0;
    const wrong = quiz.wrongInteractions ?? 0;
    const correctNames = (quiz.correctPlayers ?? []).map((p) => p.name).join(', ');
    const wrongNames = (quiz.wrongPlayers ?? []).map((p) => p.name).join(', ');

    return (
      <View style={{ marginTop: 8 }}>
        <Text style={{ color: Colors.textSecondary, fontSize: 13 }}>
          <Text style={{ fontWeight: '700', color: Colors.text }}>Participantes:</Text> {total} |{' '}
          <Text style={{ fontWeight: '700', color: Colors.text }}>Acertaram:</Text> {correct} |{' '}
          <Text style={{ fontWeight: '700', color: Colors.text }}>Erraram:</Text> {wrong}
        </Text>
        <Text style={{ color: Colors.textSecondary, fontSize: 12, marginTop: 4 }}>
          <Text style={{ fontWeight: '700', color: Colors.text }}>Acertaram:</Text> {correctNames || 'Ninguém'}
        </Text>
        <Text style={{ color: Colors.textSecondary, fontSize: 12, marginTop: 2 }}>
          <Text style={{ fontWeight: '700', color: Colors.text }}>Erraram:</Text> {wrongNames || 'Ninguém'}
        </Text>
      </View>
    );
  };

  const createdQuizzes = quizzes.filter((quiz) => !quiz.isDeleted && (!quiz.hasBeenActivated || quiz.isActive));
  const finalizedQuizzes = quizzes.filter((quiz) => !quiz.isDeleted && quiz.hasBeenActivated && !quiz.isActive);
  const deletedQuizzes = quizzes.filter((quiz) => quiz.isDeleted);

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
          <View style={{
            flexDirection: 'row',
            backgroundColor: Colors.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: Colors.border,
            marginBottom: 16,
            padding: 4,
          }}>
            <TouchableOpacity
              onPress={() => setTab('created')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: tab === 'created' ? Colors.primary : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '700',
                color: tab === 'created' ? Colors.background : Colors.textSecondary,
              }}>
                Abertos
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTab('finalized')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: tab === 'finalized' ? Colors.primary : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '700',
                color: tab === 'finalized' ? Colors.background : Colors.textSecondary,
              }}>
                Finalizados
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTab('deleted')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: tab === 'deleted' ? Colors.primary : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '700',
                color: tab === 'deleted' ? Colors.background : Colors.textSecondary,
              }}>
                Excluídos
              </Text>
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View style={{ gap: 12 }}>
              {[...Array(3)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </View>
          ) : tab === 'created' && createdQuizzes.length === 0 ? (
            <Card>
              <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>
                Nenhum quiz cadastrado. Adicione o primeiro!
              </Text>
            </Card>
          ) : tab === 'finalized' && finalizedQuizzes.length === 0 ? (
            <Card>
              <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>
                Nenhum quiz finalizado ainda.
              </Text>
            </Card>
          ) : tab === 'deleted' && deletedQuizzes.length === 0 ? (
            <Card>
              <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>
                Nenhum quiz excluido.
              </Text>
            </Card>
          ) : tab === 'created' ? (
            createdQuizzes.map((quiz) => (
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

                      {renderInteractionInfo(quiz)}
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
                      {quiz.isActive && (
                        <TouchableOpacity
                          onPress={() => setFinalizeDialog({ visible: true, quizId: quiz.id })}
                          disabled={loading}
                          style={{
                            flex: 1,
                            backgroundColor: Colors.textSecondary,
                            borderRadius: 8,
                            paddingVertical: 10,
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ color: Colors.background, fontWeight: '600' }}>
                            Finalizar
                          </Text>
                        </TouchableOpacity>
                      )}
                      {!quiz.isActive && !quiz.hasBeenActivated && (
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
                          flex: quiz.isActive || (!quiz.isActive && !quiz.hasBeenActivated) ? 0.5 : 1,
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
          ) : (
            tab === 'finalized' ? finalizedQuizzes.map((quiz) => (
              <Card key={quiz.id} style={{ marginBottom: 12 }}>
                <View>
                  <View>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: Colors.text,
                      marginBottom: 8,
                    }}>
                      {quiz.question}
                    </Text>
                    <View style={{
                      backgroundColor: Colors.textMuted,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                      alignSelf: 'flex-start',
                    }}>
                      <Text style={{ color: Colors.background, fontSize: 12, fontWeight: '700' }}>
                        FINALIZADO
                      </Text>
                    </View>

                    {renderInteractionInfo(quiz)}
                  </View>
                </View>
              </Card>
            )) : deletedQuizzes.map((quiz) => (
              <Card key={quiz.id} style={{ marginBottom: 12 }}>
                <View>
                  <View>
                    <Text style={{
                      fontSize: 16,
                      fontWeight: '600',
                      color: Colors.text,
                      marginBottom: 8,
                    }}>
                      {quiz.question}
                    </Text>
                    <View style={{
                      backgroundColor: Colors.error,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                      alignSelf: 'flex-start',
                    }}>
                      <Text style={{ color: Colors.background, fontSize: 12, fontWeight: '700' }}>
                        EXCLUÍDO
                      </Text>
                    </View>

                    {renderInteractionInfo(quiz)}
                  </View>
                </View>
              </Card>
            ))
          )}
        </ScrollView>

        {tab !== 'finalized' && (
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
        )}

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

        <Dialog
          visible={finalizeDialog.visible}
          title="Finalizar quiz"
          message="Tem certeza que deseja finalizar este quiz?"
          variant="warning"
          confirmText="Finalizar"
          cancelText="Cancelar"
          onConfirm={() => {
            const quizId = finalizeDialog.quizId;
            setFinalizeDialog({ visible: false, quizId: null });
            if (quizId) handleFinalize(quizId);
          }}
          onCancel={() => setFinalizeDialog({ visible: false, quizId: null })}
        />

        <Dialog
          visible={errorDialog.visible}
          title="Aviso"
          message={errorDialog.message}
          variant="warning"
          singleButton
          confirmText="OK"
          onConfirm={() => setErrorDialog({ visible: false, message: '' })}
        />
      </View>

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
    </>
  );
}
