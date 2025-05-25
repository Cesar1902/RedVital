import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Search as SearchIcon, MapPin, Droplet } from 'lucide-react-native';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function SearchScreen() {
  const [selectedBloodType, setSelectedBloodType] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const requestBlood = async () => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);

      if (!selectedBloodType) {
        throw new Error('Por favor seleccione un tipo de sangre');
      }

      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error('Usuario no autenticado');

      const { data: requesterProfile, error: profileError } = await supabase
        .from('profiles')
        .select('nombre, apellidos')
        .eq('id', user.id)
        .single();

      if (profileError) throw profileError;
      if (!requesterProfile) throw new Error('Perfil no encontrado');

      const { data: potentialDonors, error: searchError } = await supabase
        .from('profiles')
        .select('id, nombre, apellidos, tipo_sangre, disponible')
        .ilike('tipo_sangre', selectedBloodType)
        .eq('disponible', true)
        .neq('id', user.id);

      if (searchError) throw searchError;
      
      if (!potentialDonors || potentialDonors.length === 0) {
        throw new Error(`No hay donantes disponibles con tipo de sangre ${selectedBloodType}`);
      }

      const notifications = potentialDonors.map(donor => ({
        recipient_id: donor.id,
        sender_id: user.id,
        message: `¡Urgente! ${requesterProfile.nombre} ${requesterProfile.apellidos} necesita una donación de sangre tipo ${selectedBloodType}. ¿Puedes ayudar?`,
      }));

      const { error: notificationError } = await supabase
        .from('notifications')
        .insert(notifications);

      if (notificationError) throw notificationError;

      setSuccess(true);
      setSelectedBloodType('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar la solicitud');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Solicitar Sangre</Text>
          <Text style={styles.subtitle}>Encuentra donantes que pueden ayudarte</Text>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.bloodTypeSelector}>
            <Text style={styles.selectorLabel}>Seleccione el tipo de sangre que necesita:</Text>
            <View style={styles.bloodTypeGrid}>
              {BLOOD_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.bloodTypeButton,
                    selectedBloodType === type && styles.bloodTypeButtonSelected
                  ]}
                  onPress={() => setSelectedBloodType(type)}
                >
                  <Droplet 
                    size={16} 
                    color={selectedBloodType === type ? '#E53E3E' : '#718096'} 
                    style={styles.bloodTypeIcon}
                  />
                  <Text style={[
                    styles.bloodTypeButtonText,
                    selectedBloodType === type && styles.bloodTypeButtonTextSelected
                  ]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          <Button
            title={loading ? "Enviando solicitud..." : "Solicitar Donantes"}
            onPress={requestBlood}
            loading={loading}
            variant={selectedBloodType ? "primary" : "outline"}
          />

          {error && (
            <Text style={styles.errorText}>{error}</Text>
          )}

          {success && (
            <Text style={styles.successText}>
              Solicitud enviada con éxito. Los donantes compatibles serán notificados.
            </Text>
          )}
        </View>

        <View style={styles.infoContainer}>
          <Card style={styles.infoCard}>
            <Text style={styles.infoTitle}>¿Cómo funciona?</Text>
            <Text style={styles.infoText}>
              1. Selecciona el tipo de sangre que necesitas{'\n'}
              2. Los donantes compatibles recibirán una notificación{'\n'}
              3. Los donantes disponibles se pondrán en contacto contigo
            </Text>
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
    padding: 20,
  },
  header: {
    marginTop: 60,
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1A202C',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#718096',
  },
  searchContainer: {
    backgroundColor: '#F7FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  bloodTypeSelector: {
    marginBottom: 16,
  },
  selectorLabel: {
    fontSize: 16,
    color: '#4A5568',
    marginBottom: 12,
    fontWeight: '500',
  },
  bloodTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  bloodTypeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFF',
    minWidth: 80,
  },
  bloodTypeButtonSelected: {
    backgroundColor: '#FED7D7',
    borderColor: '#E53E3E',
  },
  bloodTypeIcon: {
    marginRight: 6,
  },
  bloodTypeButtonText: {
    fontSize: 16,
    color: '#4A5568',
    fontWeight: '600',
  },
  bloodTypeButtonTextSelected: {
    color: '#E53E3E',
  },
  errorText: {
    color: '#E53E3E',
    marginTop: 12,
    textAlign: 'center',
  },
  successText: {
    color: '#38A169',
    marginTop: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  infoContainer: {
    flex: 1,
    marginTop: 20,
  },
  infoCard: {
    backgroundColor: '#FFF',
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 16,
    color: '#4A5568',
    lineHeight: 24,
  },
  scrollContent: {
    paddingBottom: 40,
  },
});