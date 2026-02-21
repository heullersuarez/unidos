import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useApp } from '@/contexts/AppContext';
import Dialog from '@/components/ui/Dialog';

function passwordScore(pw: string) {
  const lengthOK = pw.length >= 8;
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasNumber = /\d/.test(pw);
  const hasSymbol = /[^\da-zA-Z]/.test(pw);
  const checks = [lengthOK, hasLower, hasUpper, hasNumber, hasSymbol];
  const count = checks.filter(Boolean).length;
  return { count, lengthOK, hasLower, hasUpper, hasNumber, hasSymbol };
}

export default function ChangePasswordScreen() {
  const { user, players, updatePlayer } = useApp();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ newPassword: '', confirmPassword: '' });
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });

  useEffect(() => {
    if (!user) {
      router.replace('/(auth)/login');
    }
  }, [user]);

  const currentPlayer = useMemo(() => usersPlayer(players, user?.id), [players, user?.id]);

  // password strength meters removed per request – only require 8+ chars in placeholder
  const matchValid = newPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit = newPassword.length >= 8 && matchValid && !loading;

  const handleSubmit = async () => {
    if (!user) return;
    if (!canSubmit) return;

    setLoading(true);
    setErrors({ newPassword: '', confirmPassword: '' });
    
    try {
      await updatePlayer(user.id, { password: newPassword, mustChangePassword: false });
      setDialog({
        visible: true,
        title: 'Senha atualizada',
        message: 'Sua senha foi alterada com sucesso. Bem-vindo!',
        variant: 'success',
        single: true,
        onConfirm: () => {
          setDialog({ visible: false, title: '' });
          router.replace('/(tabs)');
        },
      });
    } catch (e) {
      setErrors({ newPassword: 'Não foi possível atualizar a senha. Tente novamente.', confirmPassword: '' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Dialog
            visible={dialog.visible}
            title={dialog.title}
            message={dialog.message}
            variant={dialog.variant}
            confirmText="OK"
            cancelText="Cancelar"
            singleButton={dialog.single}
            onConfirm={dialog.onConfirm}
            onCancel={() => setDialog({ visible: false, title: '' })}
          />

          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.text, textAlign: 'center', marginBottom: 8 }}>
              Defina sua nova senha
            </Text>
            <Text style={{ fontSize: 14, color: Colors.textSecondary, textAlign: 'center' }}>
              Por segurança, é necessário trocar a senha no primeiro acesso.
            </Text>
          </View>

          <Input
            label="Nova senha"
            value={newPassword}
            onChangeText={(text) => {
              setNewPassword(text);
              if (errors.newPassword) setErrors(prev => ({ ...prev, newPassword: '' }));
            }}
            placeholder="Mínimo 8 caracteres"
            secureTextEntry={!showPw}
            leftIcon="lock-closed-outline"
            rightIcon={showPw ? 'eye-off-outline' : 'eye-outline'}
            onRightIconPress={() => setShowPw(!showPw)}
            error={errors.newPassword}
          />


          <Input
            label="Confirmar nova senha"
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text);
              if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: '' }));
            }}
            placeholder="Repita a senha"
            secureTextEntry={!showConfirm}
            leftIcon="lock-closed-outline"
            rightIcon={showConfirm ? 'eye-off-outline' : 'eye-outline'}
            onRightIconPress={() => setShowConfirm(!showConfirm)}
            error={errors.confirmPassword || (confirmPassword.length > 0 && newPassword !== confirmPassword ? 'As senhas não coincidem' : undefined)}
          />

          <Button title="Salvar nova senha" onPress={handleSubmit} loading={loading} disabled={!canSubmit} />
        </ScrollView>
      </View>
    </>
  );
}

function usersPlayer(players: ReturnType<typeof Array.prototype.slice> & any, id?: string | null) {
  if (!id) return undefined;
  return (players as any[]).find(p => p.id === id);
}
