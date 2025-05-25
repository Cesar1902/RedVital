import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { CircleUser as UserCircle, Settings, Shield, Calendar, Award, LogOut, Heart } from 'lucide-react-native';
import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useFocusEffect } from 'expo-router';

interface Profile {
  nombre: string;
  apellidos: string;
  fecha_nacimiento: string;
  tipo_sangre: string | null;
  disponible: boolean;
  telefono: string | null;
  sexo: string | null;
  email?: string;
}

export default function ProfileScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      
      if (authError) throw authError;
      
      if (!authData?.user) {
        // If no user is found, redirect to login
        router.replace('/login');
        return;
      }

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('nombre, apellidos, fecha_nacimiento, tipo_sangre, disponible, telefono, sexo')
        .eq('id', authData.user.id)
        .single();

      if (profileError) throw profileError;
      
      setProfile({ ...data, email: authData.user.email });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar el perfil');
    } finally {
      setLoading(false);
    }
  }, []);

  // Use useFocusEffect to refresh profile when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [fetchProfile])
  );

  // Subscribe to real-time changes
  useEffect(() => {
    const setupSubscription = async () => {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return;

      const channel = supabase
        .channel('profile_changes')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'profiles',
            filter: `id=eq.${authData.user.id}`,
          },
          (payload) => {
            setProfile(current => current ? { ...current, ...payload.new } : null);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    setupSubscription();
  }, []);

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.replace('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cerrar sesión');
    }
  };

  const calculateAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  };

  const formatSexo = (sexo: string | null) => {
    switch (sexo) {
      case 'M':
        return 'Masculino';
      case 'F':
        return 'Femenino';
      case 'O':
        return 'Otro';
      default:
        return 'No especificado';
    }
  };

  const showComingSoonAlert = (title: string) => {
    Alert.alert(
      title,
      'Esta funcionalidad estará disponible próximamente.',
      [{ text: 'OK' }]
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text>Cargando perfil...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.errorText}>{error}</Text>
        <Button title="Reintentar" onPress={fetchProfile} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text>No se encontró el perfil</Text>
        <Button title="Iniciar sesión" onPress={() => router.replace('/login')} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <UserCircle size={80} color="#E53E3E" />
        <Text style={styles.name}>
          {`${profile.nombre} ${profile.apellidos}`}
        </Text>
        {profile.tipo_sangre && (
          <View style={styles.bloodTypeTag}>
            <Text style={styles.bloodTypeText}>{profile.tipo_sangre}</Text>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Información Personal</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Edad</Text>
            <Text style={styles.infoValue}>
              {`${calculateAge(profile.fecha_nacimiento)} años`}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Correo electrónico</Text>
            <Text style={styles.infoValue}>{profile.email}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Teléfono</Text>
            <Text style={styles.infoValue}>
              {profile.telefono || 'No especificado'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Sexo</Text>
            <Text style={styles.infoValue}>
              {formatSexo(profile.sexo)}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Estado</Text>
            <Text style={[
              styles.infoValue,
              profile.disponible ? styles.activeStatus : styles.inactiveStatus
            ]}>
              {profile.disponible ? 'Activo' : 'Inactivo'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.menuSection}>
        {[
          { icon: Settings, title: 'Configuración', color: '#4A5568' },
          { icon: Shield, title: 'Privacidad', color: '#38A169' },
          { icon: Calendar, title: 'Historial', color: '#3182CE' },
          { icon: Award, title: 'Logros', color: '#D69E2E' },
        ].map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.menuItem}
            onPress={() => showComingSoonAlert(item.title)} // Llama a la función al presionar
          >
            <item.icon size={24} color={item.color} />
            <Text style={styles.menuItemText}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.logoutContainer}>
        <Button
          title="Cerrar Sesión"
          onPress={handleLogout}
          variant="outline"
        />
      </View>

      <View style={styles.logoContainer}>
        <View style={styles.logoCircle}>
          <Heart size={10} color="#E53E3E" />
        </View>
        <Text style={styles.attribution}>InnovaVital Group</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#E53E3E',
    marginBottom: 16,
    textAlign: 'center',
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2D3748',
    marginTop: 12,
    marginBottom: 8,
  },
  bloodTypeTag: {
    backgroundColor: '#FED7D7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  bloodTypeText: {
    color: '#E53E3E',
    fontWeight: 'bold',
    fontSize: 16,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  infoLabel: {
    fontSize: 14,
    color: '#718096',
  },
  infoValue: {
    fontSize: 14,
    color: '#2D3748',
    fontWeight: '500',
  },
  activeStatus: {
    color: '#38A169',
  },
  inactiveStatus: {
    color: '#E53E3E',
  },
  menuSection: {
    padding: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  menuItemText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#2D3748',
  },
  logoutContainer: {
    padding: 20,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logoCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E53E3E',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  attribution: {
    color: '#718096',
    fontSize: 14,
    fontWeight: '500',
  },
});