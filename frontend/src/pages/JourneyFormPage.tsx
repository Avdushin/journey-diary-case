import { Button, Card, Group, NumberInput, SimpleGrid, Slider, Stack, Switch, TagsInput, Text, Textarea, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../providers/AuthProvider';
import type { Journey, JourneyInput } from '../types';

const emptyJourney: JourneyInput = {
  title: '',
  description: '',
  country: '',
  city: '',
  latitude: null,
  longitude: null,
  startDate: '',
  endDate: '',
  cost: 0,
  currency: 'RUB',
  images: [],
  heritageSites: [],
  placesToVisit: [],
  transportRating: 5,
  safetyRating: 5,
  crowdRating: 5,
  natureRating: 5,
  isPublic: true,
};

function toInput(journey: Journey): JourneyInput {
  return {
    title: journey.title,
    description: journey.description,
    country: journey.country,
    city: journey.city,
    latitude: journey.latitude,
    longitude: journey.longitude,
    startDate: journey.startDate?.slice(0, 10) ?? '',
    endDate: journey.endDate?.slice(0, 10) ?? '',
    cost: Number(journey.cost),
    currency: journey.currency,
    images: journey.images,
    heritageSites: journey.heritageSites,
    placesToVisit: journey.placesToVisit,
    transportRating: journey.transportRating,
    safetyRating: journey.safetyRating,
    crowdRating: journey.crowdRating,
    natureRating: journey.natureRating,
    isPublic: journey.isPublic,
  };
}

export function JourneyFormPage({ editMode = false }: { editMode?: boolean }) {
  const { token } = useAuth();
  const params = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<JourneyInput>({
    initialValues: emptyJourney,
    validate: {
      title: (value) => (value.trim().length < 3 ? 'Минимум 3 символа' : null),
      cost: (value) => (value < 0 ? 'Стоимость не может быть отрицательной' : null),
    },
  });

  useEffect(() => {
    const id = Number(params.id);
    if (!editMode || !id || !token) return;
    api.getJourney(id, token)
      .then((journey) => form.setValues(toInput(journey)))
      .catch((err) => setError(err instanceof Error ? err.message : 'Не удалось загрузить запись'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editMode, params.id, token]);

  async function submit(values: JourneyInput) {
    if (!token) return;
    setSubmitting(true);
    setError('');
    try {
      if (editMode) {
        await api.updateJourney(token, Number(params.id), values);
      } else {
        await api.createJourney(token, values);
      }
      navigate('/me');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить путешествие');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card withBorder radius="xl" shadow="sm" p="xl">
      <form onSubmit={form.onSubmit(submit)}>
        <Stack gap="lg">
          <div>
            <Title order={1}>{editMode ? 'Редактировать путешествие' : 'Новая запись о путешествии'}</Title>
            <Text c="dimmed">Заполните впечатления, геопозицию, бюджет, изображения и оценки.</Text>
          </div>

          <SimpleGrid cols={{ base: 1, md: 2 }}>
            <TextInput label="Название" placeholder="Неделя в Карелии" required {...form.getInputProps('title')} />
            <Switch label="Публичная запись" checked={form.values.isPublic} {...form.getInputProps('isPublic', { type: 'checkbox' })} />
          </SimpleGrid>

          <Textarea label="Описание" minRows={5} placeholder="Опишите маршрут, впечатления и полезные советы" {...form.getInputProps('description')} />

          <SimpleGrid cols={{ base: 1, md: 2 }}>
            <TextInput label="Страна" placeholder="Россия" {...form.getInputProps('country')} />
            <TextInput label="Город / регион" placeholder="Карелия" {...form.getInputProps('city')} />
            <NumberInput label="Широта" decimalScale={6} min={-90} max={90} {...form.getInputProps('latitude')} />
            <NumberInput label="Долгота" decimalScale={6} min={-180} max={180} {...form.getInputProps('longitude')} />
            <TextInput label="Дата начала" type="date" {...form.getInputProps('startDate')} />
            <TextInput label="Дата окончания" type="date" {...form.getInputProps('endDate')} />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, md: 2 }}>
            <NumberInput label="Стоимость" min={0} decimalScale={2} {...form.getInputProps('cost')} />
            <TextInput label="Валюта" placeholder="RUB" {...form.getInputProps('currency')} />
          </SimpleGrid>

          <TagsInput label="Изображения мест" description="Добавьте URL изображений и нажмите Enter" placeholder="https://..." {...form.getInputProps('images')} />
          <TagsInput label="Места культурного наследия" placeholder="Эрмитаж" {...form.getInputProps('heritageSites')} />
          <TagsInput label="Места для посещения" placeholder="Парк, музей, смотровая площадка" {...form.getInputProps('placesToVisit')} />

          <SimpleGrid cols={{ base: 1, md: 2 }}>
            <SliderBlock label="Удобство передвижения" value={form.values.transportRating} onChange={(value) => form.setFieldValue('transportRating', value)} />
            <SliderBlock label="Безопасность" value={form.values.safetyRating} onChange={(value) => form.setFieldValue('safetyRating', value)} />
            <SliderBlock label="Населённость / людность" value={form.values.crowdRating} onChange={(value) => form.setFieldValue('crowdRating', value)} />
            <SliderBlock label="Растительность / природа" value={form.values.natureRating} onChange={(value) => form.setFieldValue('natureRating', value)} />
          </SimpleGrid>

          {error && <Text c="red">{error}</Text>}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => navigate(-1)}>Отмена</Button>
            <Button type="submit" loading={submitting}>{editMode ? 'Сохранить' : 'Создать'}</Button>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}

function SliderBlock({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <Stack gap={6}>
      <Group justify="space-between">
        <Text fw={500}>{label}</Text>
        <Text c="dimmed">{value}/10</Text>
      </Group>
      <Slider min={1} max={10} step={1} marks={[{ value: 1, label: '1' }, { value: 5, label: '5' }, { value: 10, label: '10' }]} value={value} onChange={onChange} />
    </Stack>
  );
}
