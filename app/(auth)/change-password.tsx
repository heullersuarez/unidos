import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import Colors from '@/constants/Colors';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useApp } from '@/contexts/AppContext';
import Dialog from '@/components/ui/Dialog';
import { AuthService } from '@/utils/auth';

function passwordScore(pw: string) {
  const lengthOK = pw.length >= 6;
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasNumber = /\d/.test(pw);
  const hasSymbol = /[^\da-zA-Z]/.test(pw);
  const checks = [lengthOK, hasLower, hasUpper, hasNumber, hasSymbol];
  const count = checks.filter(Boolean).length;
  return { count, lengthOK, hasLower, hasUpper, hasNumber, hasSymbol };
}

export default function ChangePasswordScreen() {
  const { user, refreshData } = useApp();
  const [currentPassword, setCurrentPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [errors, setErrors] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [dialog, setDialog] = useState<{ visible: boolean; title: string; message?: string; variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info'; onConfirm?: () => void; single?: boolean }>({ visible: false, title: '' });

  useEffect(() => {
    if (!user) {
      router.replace('/(auth)/login');
    }
  }, [user]);

  const matchValid = newPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit = currentPassword.length >= 6 && newPassword.length >= 6 && matchValid && currentPassword !== newPassword;

  const handleSubmit = async () => {
    if (!user) return;
    setSubmitAttempted(true);

    const nextErrors = { currentPassword: '', newPassword: '', confirmPassword: '' };

    if (currentPassword.trim().length < 6) {
      nextErrors.currentPassword = 'Senha incorreta';
    }
    if (newPassword.trim().length < 6) {
      nextErrors.newPassword = 'A nova senha deve ter pelo menos 6 caracteres';
    }
    if (currentPassword === newPassword && newPassword.length > 0) {
      nextErrors.newPassword = 'A nova senha não pode ser igual à senha atual';
    }
    if (!matchValid) {
      nextErrors.confirmPassword = 'As senhas não coincidem';
    }

    if (nextErrors.currentPassword || nextErrors.newPassword || nextErrors.confirmPassword) {
      setErrors(nextErrors);
      return;
    }
    if (!canSubmit || loading) return;

    setLoading(true);
    setErrors({ currentPassword: '', newPassword: '', confirmPassword: '' });
    
    try {
      await AuthService.changePassword(currentPassword, newPassword);
      await refreshData();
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
    } catch (e: any) {
      const msg = e?.message || 'Não foi possível atualizar a senha. Tente novamente.';
      setErrors({ currentPassword: msg.toLowerCase().includes('senha') ? msg : '', newPassword: msg, confirmPassword: '' });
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
            label="Senha atual"
            value={currentPassword}
            onChangeText={(text) => {
              setCurrentPassword(text);
              if (errors.currentPassword) setErrors(prev => ({ ...prev, currentPassword: '' }));
            }}
            placeholder="Digite sua senha atual"
            secureTextEntry={!showCurrentPw}
            leftIcon="lock-closed-outline"
            rightIcon={showCurrentPw ? 'eye-off-outline' : 'eye-outline'}
            onRightIconPress={() => setShowCurrentPw(!showCurrentPw)}
            error={errors.currentPassword}
          />

          <Input
            label="Nova senha"
            value={newPassword}
            onChangeText={(text) => {
              setNewPassword(text);
              if (errors.newPassword) setErrors(prev => ({ ...prev, newPassword: '' }));
            }}
            placeholder="Mínimo 6 caracteres"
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
            error={submitAttempted ? errors.confirmPassword : ''}
          />

          <Button style={{ marginTop: 24 }} title="Salvar nova senha" onPress={handleSubmit} loading={loading} />
        </ScrollView>
      </View>
    </>
  );
}

function usersPlayer(players: ReturnType<typeof Array.prototype.slice> & any, id?: string | null) {
  if (!id) return undefined;
  return (players as any[]).find(p => p.id === id);
}
