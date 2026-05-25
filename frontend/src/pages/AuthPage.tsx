import { Anchor, Button, Card, Group, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../providers/AuthProvider';

export function AuthPage() {
  const { token, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    initialValues: { name: '', email: '', password: '' },
    validate: {
      name: (value) => (mode === 'register' && value.trim().length < 2 ? 'Введите имя' : null),
      email: (value) => (/^\S+@\S+$/.test(value) ? null : 'Введите email'),
      password: (value) => (value.length < 6 ? 'Минимум 6 символов' : null),
    },
  });

  if (token) {
    return <Navigate to="/" replace />;
  }

  async function submit(values: typeof form.values) {
    setSubmitting(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(values.email, values.password);
      } else {
        await register(values.name, values.email, values.password);
      }
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка авторизации');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card maw={480} mx="auto" mt="xl" p="xl" radius="lg" shadow="md" withBorder>
      <form onSubmit={form.onSubmit(submit)}>
        <Stack>
          <Title order={2}>{mode === 'login' ? 'Вход' : 'Регистрация'}</Title>
          {mode === 'register' && <TextInput label="Имя" placeholder="Алексей" {...form.getInputProps('name')} />}
          <TextInput label="Email" placeholder="user@example.com" {...form.getInputProps('email')} />
          <PasswordInput label="Пароль" placeholder="Минимум 6 символов" {...form.getInputProps('password')} />
          {error && <Text c="red" size="sm">{error}</Text>}
          <Button type="submit" loading={submitting}>{mode === 'login' ? 'Войти' : 'Создать аккаунт'}</Button>
          <Group justify="center" gap={4}>
            <Text size="sm">{mode === 'login' ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}</Text>
            <Anchor component="button" type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Зарегистрироваться' : 'Войти'}
            </Anchor>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
