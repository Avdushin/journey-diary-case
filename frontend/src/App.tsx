import type { ReactNode } from 'react';
import {
  AppShell,
  Box,
  Button,
  Container,
  Group,
  Loader,
  Text,
  Title,
} from '@mantine/core';
import {
  IconMap2,
  IconPlus,
  IconRoute,
  IconUserCircle,
} from '@tabler/icons-react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './providers/AuthProvider';
import { AuthPage } from './pages/AuthPage';
import { ExplorePage } from './pages/ExplorePage';
import { JourneyFormPage } from './pages/JourneyFormPage';
import { MyJourneysPage } from './pages/MyJourneysPage';
import { JourneyDetailsPage } from './pages/JourneyDetailsPage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { token, loading } = useAuth();
  if (loading) {
    return <Loader />;
  }
  if (!token) {
    return <Navigate to='/auth' replace />;
  }
  return children;
}

function Navigation() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <AppShell.Header>
      <Container size='lg' h='100%'>
        <Group h='100%' justify='space-between'>
          <Group
            gap='xs'
            component={Link}
            to='/'
            style={{ color: 'inherit', textDecoration: 'none' }}
          >
            <IconMap2 size={30} />
            <Box>
              <Title order={3} lh={1}>
                Дневник путешествий
              </Title>
              <Text size='xs' c='dimmed'>
                case №5
              </Text>
            </Box>
          </Group>

          <Group gap='xs'>
            <Button
              component={Link}
              to='/'
              variant={location.pathname === '/' ? 'light' : 'subtle'}
              leftSection={<IconRoute size={16} />}
            >
              Лента
            </Button>
            {user ? (
              <>
                <Button
                  component={Link}
                  to='/new'
                  leftSection={<IconPlus size={16} />}
                >
                  Запись
                </Button>
                <Button
                  component={Link}
                  to='/me'
                  variant='subtle'
                  leftSection={<IconUserCircle size={16} />}
                >
                  Мои
                </Button>
                <Button variant='default' onClick={logout}>
                  Выйти
                </Button>
              </>
            ) : (
              <Button component={Link} to='/auth'>
                Войти
              </Button>
            )}
          </Group>
        </Group>
      </Container>
    </AppShell.Header>
  );
}

export default function App() {
  return (
    <AppShell header={{ height: 72 }} padding='md'>
      <Navigation />
      <AppShell.Main>
        <Container size='lg'>
          <Routes>
            <Route path='/' element={<ExplorePage />} />
            <Route path='/auth' element={<AuthPage />} />
            <Route path='/journeys/:id' element={<JourneyDetailsPage />} />
            <Route
              path='/new'
              element={
                <ProtectedRoute>
                  <JourneyFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path='/edit/:id'
              element={
                <ProtectedRoute>
                  <JourneyFormPage editMode />
                </ProtectedRoute>
              }
            />
            <Route
              path='/me'
              element={
                <ProtectedRoute>
                  <MyJourneysPage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
