import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/Card';
import { Heart } from 'lucide-react-native';

interface RequesterProfile {
  nombre: string;
  apellidos: string;
  telefono: string | null;
}

interface Notification {
  message: string;
}

export default function RequesterDetails() {
  const { id } = useLocalSearchParams();
  const [requester, setRequester] = useState<RequesterProfile | null>(null);
  const [notification, setNotification] = useState<Notification | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRequesterAndNotification();
  }, [id]);

  const fetchRequesterAndNotification = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch profile data
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('nombre, apellidos, telefono')
        .eq('id', id)
        .single();

      if (profileError) throw profileError;
      setRequester(profileData);

      // Fetch the notification to get the requested blood type
      const { data: notificationData, error: notificationError } = await supabase
        .from('notifications')
        .select('message')
        .eq('sender_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (notificationError) throw notificationError;
      setNotification(notificationData);

      // Fetch email using Edge Function
      const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/get-user-email`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id }),
      });

      const emailData = await response.json();
      if (emailData.error) throw new Error(emailData.error);
      setEmail(emailData.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos del solicitante');
    } finally {
      setLoading(false);
    }
  };

  const extractBloodType = (message: string): string => {
    const match = message.match(/tipo\s+([ABO][+-])/i);
    return match ? match[1] : 'No especificado';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Cargando datos del solicitante...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (!requester || !notification) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>No se encontró el solicitante</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen 
        options={{
          title: 'Detalles del Solicitante',
          headerShown: true,
        }} 
      />
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Heart color="#E53E3E" size={32} />
          <Text style={styles.title}>Solicitante de Sangre</Text>
          <Text style={styles.subtitle}>Información de contacto</Text>
        </View>

        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Nombre completo</Text>
            <Text style={styles.value}>{requester.nombre} {requester.apellidos}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Tipo de sangre solicitado</Text>
            <Text style={styles.bloodType}>{extractBloodType(notification.message)}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Correo electrónico</Text>
            <Text style={styles.value}>{email || 'No disponible'}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Teléfono</Text>
            <Text style={styles.value}>{requester.telefono || 'No especificado'}</Text>
          </View>
        </Card>

        <Card style={styles.instructionsCard}>
          <Text style={styles.instructionsTitle}>¿Cómo ayudar?</Text>
          <Text style={styles.instructionsText}>
            1. Contacta al solicitante por teléfono o correo{'\n'}
            2. Coordina el lugar y hora de la donación{'\n'}
            3. Asegúrate de estar en condiciones para donar{'\n'}
            4. Lleva tu identificación al centro de donación
          </Text>
        </Card>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  loadingText: {
    fontSize: 16,
    color: '#718096',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#E53E3E',
    textAlign: 'center',
  },
  header: {
    alignItems: 'center',
    padding: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2D3748',
    marginTop: 12,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#718096',
  },
  infoCard: {
    margin: 20,
    marginTop: 0,
  },
  infoRow: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#718096',
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    color: '#2D3748',
    fontWeight: '500',
  },
  bloodType: {
    fontSize: 16,
    color: '#E53E3E',
    fontWeight: 'bold',
  },
  instructionsCard: {
    margin: 20,
    marginTop: 0,
    backgroundColor: '#F7FAFC',
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 12,
  },
  instructionsText: {
    fontSize: 16,
    color: '#4A5568',
    lineHeight: 24,
  },
});