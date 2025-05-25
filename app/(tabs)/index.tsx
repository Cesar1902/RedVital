import { View, Text, StyleSheet, Image, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Droplet, Heart, CircleCheck as CheckCircle2, Circle as XCircle, TriangleAlert as AlertTriangle } from 'lucide-react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useFocusEffect } from 'expo-router';

export default function DonateScreen() {
  const [isAvailable, setIsAvailable] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAvailability = useCallback(async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError) {
        throw authError;
      }
      
      if (!user) {
        console.warn('User is not authenticated, skipping fetch.');
        return;
      }

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('disponible')
        .eq('id', user.id)
        .single();

      if (profileError) throw profileError;
      
      setIsAvailable(data?.disponible ?? true);
    } catch (err) {
      console.error('Error fetching availability:', err);
      setError(err instanceof Error ? err.message : 'Error al cargar disponibilidad');
    }
  }, []);

  // Use useFocusEffect to refresh availability when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchAvailability();
    }, [fetchAvailability])
  );

  // Subscribe to real-time changes
  useEffect(() => {
    const subscription = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const channel = supabase
          .channel('profile_changes')
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'profiles',
              filter: `id=eq.${session.user.id}`,
            },
            (payload) => {
              setIsAvailable(payload.new.disponible);
            }
          )
          .subscribe();

        return () => {
          supabase.removeChannel(channel);
        };
      }
    });

    return () => {
      subscription.data.subscription.unsubscribe();
    };
  }, []);

  const toggleAvailability = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError) {
        throw authError;
      }

      if (!user) {
        throw new Error('Usuario no autenticado');
      }

      const newAvailability = !isAvailable;
      
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ disponible: newAvailability })
        .eq('id', user.id);

      if (updateError) throw updateError;

      setIsAvailable(newAvailability);
    } catch (err) {
      console.error('Error toggling availability:', err);
      setError(err instanceof Error ? err.message : 'Error al actualizar disponibilidad');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?q=80&w=2070&auto=format&fit=crop' }}
          style={styles.headerImage}
        />
        
        <LinearGradient
          colors={['rgba(255,255,255,0)', '#FFF']}
          style={styles.gradient}
        />

        <View style={styles.content}>
          <View style={styles.header}>
            <Heart color="#E53E3E" size={32} />
            <Text style={styles.title}>Donar Sangre</Text>
            <Text style={styles.subtitle}>Tu donación puede salvar vidas</Text>
          </View>

          <Card style={styles.warningCard}>
            <View style={styles.warningHeader}>
              <AlertTriangle color="#F6AD55" size={24} />
              <Text style={styles.warningText}>
                Por favor, lee los requisitos y condiciones para donar que se encuentran más abajo
              </Text>
            </View>
          </Card>

          <Card style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <Droplet color="#E53E3E" size={24} />
              <Text style={styles.statusTitle}>Estado actual</Text>
            </View>
            <Text style={[
              styles.statusText,
              !isAvailable && styles.statusTextUnavailable
            ]}>
              {isAvailable ? 'Disponible para donar' : 'No disponible para donar'}
            </Text>
          </Card>
        
          <Button 
            title={isAvailable ? "Marcar como no disponible" : "Marcar como disponible"}
            onPress={toggleAvailability}
            loading={loading}
            variant={isAvailable ? "danger" : "primary"}
          />

          {error && (
            <Text style={styles.errorText}>{error}</Text>
          )}

          <Card style={styles.requirementsCard}>
            <View style={styles.requirementsHeader}>
              <CheckCircle2 color="#38A169" size={24} />
              <Text style={styles.requirementsTitle}>Requisitos para donar sangre</Text>
            </View>

            <View style={styles.requirementsList}>
              <Text style={styles.requirementSection}>Edad:</Text>
              <Text style={styles.requirementText}>• Tener entre 18 y 65 años (en algunos países hasta 70 si es donante habitual).</Text>

              <Text style={styles.requirementSection}>Peso:</Text>
              <Text style={styles.requirementText}>• Pesar más de 50 kg (110 lb aprox).</Text>

              <Text style={styles.requirementSection}>Estado de salud general:</Text>
              <Text style={styles.requirementText}>• Sentirse bien de salud el día de la donación.</Text>
              <Text style={styles.requirementText}>• No estar cursando enfermedades infecciosas, fiebre o malestar general.</Text>

              <Text style={styles.requirementSection}>Alimentación:</Text>
              <Text style={styles.requirementText}>• Haber comido algo ligero antes de donar (no en ayunas ni después de comidas pesadas o grasas).</Text>

              <Text style={styles.requirementSection}>Tiempo entre donaciones:</Text>
              <Text style={styles.requirementText}>• Hombres: cada 3 meses (mínimo 90 días).</Text>
              <Text style={styles.requirementText}>• Mujeres: cada 4 meses (mínimo 120 días).</Text>

              <Text style={styles.requirementSection}>Presión arterial y hemoglobina:</Text>
              <Text style={styles.requirementText}>• Tener valores dentro de los rangos normales (esto se evalúa antes de donar).</Text>
            </View>
          </Card>

          <Card style={styles.restrictionsCard}>
            <View style={styles.requirementsHeader}>
              <XCircle color="#E53E3E" size={24} />
              <Text style={styles.requirementsTitle}>Condiciones que impiden donar</Text>
            </View>

            <View style={styles.requirementsList}>
              <Text style={styles.requirementText}>• Enfermedades infecciosas como VIH, hepatitis B o C, sífilis, etc.</Text>
              <Text style={styles.requirementText}>• Anemia no tratada.</Text>
              <Text style={styles.requirementText}>• Uso reciente de ciertos medicamentos.</Text>
              <Text style={styles.requirementText}>• Ciertos tratamientos médicos o enfermedades crónicas mal controladas.</Text>
              <Text style={styles.requirementText}>• Haber viajado recientemente a zonas con riesgo de malaria, dengue o zika.</Text>
              <Text style={styles.requirementText}>• Estar embarazada o en periodo de lactancia.</Text>
            </View>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  scrollContent: {
    flexGrow: 1,
  },
  headerImage: {
    width: '100%',
    height: 300,
    position: 'absolute',
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 200,
    height: 100,
  },
  content: {
    flex: 1,
    paddingTop: 260,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1A202C',
    marginTop: 12,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#718096',
  },
  warningCard: {
    marginBottom: 16,
    backgroundColor: '#FFFAF0',
    borderWidth: 1,
    borderColor: '#F6AD55',
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  warningText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#744210',
    lineHeight: 20,
  },
  statusCard: {
    marginBottom: 20,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2D3748',
    marginLeft: 8,
  },
  statusText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#38A169',
    marginBottom: 8,
  },
  statusTextUnavailable: {
    color: '#E53E3E',
  },
  errorText: {
    color: '#E53E3E',
    textAlign: 'center',
    marginTop: 8,
  },
  requirementsCard: {
    marginTop: 24,
    backgroundColor: '#F7FAFC',
  },
  restrictionsCard: {
    marginTop: 24,
    backgroundColor: '#FFF5F5',
  },
  requirementsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  requirementsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2D3748',
    marginLeft: 8,
  },
  requirementsList: {
    paddingLeft: 8,
  },
  requirementSection: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D3748',
    marginTop: 12,
    marginBottom: 4,
  },
  requirementText: {
    fontSize: 14,
    color: '#4A5568',
    lineHeight: 20,
    marginBottom: 8,
  },
});