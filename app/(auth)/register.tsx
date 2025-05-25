import { useState } from 'react';
import { View, Text, StyleSheet, Image, TextInput, TouchableOpacity, ScrollView, Platform, Modal, Pressable } from 'react-native';
import { Link, router } from 'expo-router';
import { Button } from '@/components/Button';
import { Heart } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDER_OPTIONS = [
  { value: 'M', label: 'Masculino' },
  { value: 'F', label: 'Femenino' },
  { value: 'O', label: 'Prefiero no decirlo' }
];

export default function RegisterScreen() {
  const [formData, setFormData] = useState({
    nombre: '',
    apellidos: '',
    email: '',
    confirmEmail: '',
    password: '',
    telefono: '',
    tipoSangre: '',
    sexo: '',
    fechaNacimiento: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showBloodTypePicker, setShowBloodTypePicker] = useState(false);
  const [showGenderPicker, setShowGenderPicker] = useState(false);

  const validateDate = (dateStr: string) => {
    const cleanDate = dateStr.replace(/[^\d/]/g, '');
    const parts = cleanDate.split('/');
    
    if (parts.length === 3) {
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]);
      const day = parseInt(parts[2]);
      
      if (year < 1940 || year > 2007) {
        return 'Año inválido.';
      }
      
      if (month < 1 || month > 12) {
        return 'Mes inválido.';
      }
      
      const daysInMonth = new Date(year, month, 0).getDate();
      if (day < 1 || day > daysInMonth) {
        return `Día inválido para el mes seleccionado. Debe estar entre 01 y ${daysInMonth}`;
      }
      
      const formattedDate = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      return formattedDate;
    }
    
    return null;
  };

  const validateForm = () => {
    if (!formData.nombre.trim()) {
      throw new Error('El nombre es requerido');
    }

    if (!formData.apellidos.trim()) {
      throw new Error('Los apellidos son requeridos');
    }

    if (!formData.email.trim()) {
      throw new Error('El correo electrónico es requerido');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      throw new Error('El correo electrónico no es válido');
    }

    if (formData.email !== formData.confirmEmail) {
      throw new Error('Los correos electrónicos no coinciden');
    }

    if (!formData.password || formData.password.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres');
    }

    if (!formData.tipoSangre) {
      throw new Error('El tipo de sangre es requerido');
    }

    if (!BLOOD_TYPES.includes(formData.tipoSangre)) {
      throw new Error('El tipo de sangre seleccionado no es válido');
    }

    const validatedDate = validateDate(formData.fechaNacimiento);
    if (typeof validatedDate !== 'string') {
      throw new Error('La fecha de nacimiento no es válida');
    }

    return validatedDate;
  };

  const handleDateChange = (text: string) => {
    let formatted = text.replace(/[^\d/]/g, '');
    
    if (formatted.length >= 4 && !formatted.includes('/')) {
      formatted = formatted.slice(0, 4) + '/' + formatted.slice(4);
    }
    if (formatted.length >= 7 && formatted.split('/').length === 2) {
      formatted = formatted.slice(0, 7) + '/' + formatted.slice(7);
    }
    
    if (formatted.length <= 10) {
      setFormData({ ...formData, fechaNacimiento: formatted });
    }
  };

  const handleRegister = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('Validating form data...');
      const validatedDate = validateForm();

      console.log('Creating user account...');
      const { error: signUpError, data: { user } } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      });

      if (signUpError) throw signUpError;
      if (!user) throw new Error('No se pudo crear el usuario');

      console.log('Creating user profile...');
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          nombre: formData.nombre.trim(),
          apellidos: formData.apellidos.trim(),
          telefono: formData.telefono.trim(),
          tipo_sangre: formData.tipoSangre,
          sexo: formData.sexo,
          fecha_nacimiento: validatedDate,
          disponible: true,
        });

      if (profileError) throw profileError;

      console.log('Registration successful!');
      router.replace('/(tabs)');
    } catch (err) {
      console.error('Registration error:', err);
      setError(err instanceof Error ? err.message : 'Error durante el registro');
    } finally {
      setLoading(false);
    }
  };

  const renderPicker = (
    visible: boolean,
    onClose: () => void,
    options: { value: string; label: string }[] | string[],
    selectedValue: string,
    onSelect: (value: string) => void,
    title: string
  ) => (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{title}</Text>
          <ScrollView style={styles.pickerContainer}>
            {options.map((option) => {
              const value = typeof option === 'string' ? option : option.value;
              const label = typeof option === 'string' ? option : option.label;
              return (
                <Pressable
                  key={value}
                  style={[
                    styles.pickerItem,
                    value === selectedValue && styles.pickerItemSelected
                  ]}
                  onPress={() => {
                    onSelect(value);
                    onClose();
                  }}
                >
                  <Text style={[
                    styles.pickerItemText,
                    value === selectedValue && styles.pickerItemTextSelected
                  ]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
            <Text style={styles.modalCloseButtonText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <ScrollView style={styles.container}>
      <Image
        source={{ uri: 'https://bing.com/th/id/BCO.ae11c240-b56f-414b-922e-28eb0644454e.png' }}
        style={styles.backgroundImage}
      />
      <View style={styles.overlay} />
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Únete a nosotros</Text>
          <Text style={styles.subtitle}>Tu donación puede salvar vidas</Text>
        </View>

        <View style={styles.form}>
          {error && (
            <Text style={styles.errorText}>{error}</Text>
          )}

          <TextInput
            style={styles.input}
            placeholder="Nombre"
            placeholderTextColor="#A0AEC0"
            value={formData.nombre}
            onChangeText={(text) => setFormData({...formData, nombre: text})}
            editable={!loading}
          />

          <TextInput
            style={styles.input}
            placeholder="Apellidos"
            placeholderTextColor="#A0AEC0"
            value={formData.apellidos}
            onChangeText={(text) => setFormData({...formData, apellidos: text})}
            editable={!loading}
          />

          <TextInput
            style={styles.input}
            placeholder="Fecha de nacimiento (YYYY/MM/DD)"
            placeholderTextColor="#A0AEC0"
            value={formData.fechaNacimiento}
            onChangeText={handleDateChange}
            keyboardType="numeric"
            maxLength={10}
            editable={!loading}
          />

          <TextInput
            style={styles.input}
            placeholder="Correo electrónico"
            placeholderTextColor="#A0AEC0"
            value={formData.email}
            onChangeText={(text) => setFormData({...formData, email: text})}
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!loading}
          />

          <TextInput
            style={styles.input}
            placeholder="Confirmar correo electrónico"
            placeholderTextColor="#A0AEC0"
            value={formData.confirmEmail}
            onChangeText={(text) => setFormData({...formData, confirmEmail: text})}
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!loading}
          />

          <TextInput
            style={styles.input}
            placeholder="Contraseña"
            placeholderTextColor="#A0AEC0"
            value={formData.password}
            onChangeText={(text) => setFormData({...formData, password: text})}
            secureTextEntry
            editable={!loading}
          />

          <TextInput
            style={styles.input}
            placeholder="Número de teléfono"
            placeholderTextColor="#A0AEC0"
            value={formData.telefono}
            onChangeText={(text) => setFormData({...formData, telefono: text})}
            keyboardType="phone-pad"
            editable={!loading}
          />

          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowBloodTypePicker(true)}
            disabled={loading}
          >
            <Text style={styles.pickerButtonText}>
              {formData.tipoSangre || 'Selecciona tu tipo de sangre'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowGenderPicker(true)}
            disabled={loading}
          >
            <Text style={styles.pickerButtonText}>
              {GENDER_OPTIONS.find(opt => opt.value === formData.sexo)?.label || 'Selecciona tu sexo'}
            </Text>
          </TouchableOpacity>

          {renderPicker(
            showBloodTypePicker,
            () => setShowBloodTypePicker(false),
            BLOOD_TYPES,
            formData.tipoSangre,
            (value) => setFormData({...formData, tipoSangre: value}),
            'Selecciona tu tipo de sangre'
          )}

          {renderPicker(
            showGenderPicker,
            () => setShowGenderPicker(false),
            GENDER_OPTIONS,
            formData.sexo,
            (value) => setFormData({...formData, sexo: value}),
            'Selecciona tu sexo'
          )}

          <Button
            title={loading ? "Registrando..." : "Registrarse"}
            onPress={handleRegister}
            loading={loading}
          />

          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>¿Ya tienes una cuenta? </Text>
            <Link href="/login" asChild>
              <TouchableOpacity>
                <Text style={styles.loginLink}>Inicia sesión</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>

        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <Heart size={10} color="#E53E3E" />
          </View>
          <Text style={styles.attribution}>InnovaVital Group</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#E2E8F0',
    textAlign: 'center',
  },
  form: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  input: {
    backgroundColor: '#F7FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    fontSize: 16,
    color: '#2D3748',
  },
  pickerButton: {
    backgroundColor: '#F7FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#718096',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 16,
    textAlign: 'center',
  },
  pickerContainer: {
    maxHeight: 300,
  },
  pickerItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  pickerItemSelected: {
    backgroundColor: '#FED7D7',
  },
  pickerItemText: {
    fontSize: 16,
    color: '#2D3748',
  },
  pickerItemTextSelected: {
    color: '#E53E3E',
    fontWeight: '600',
  },
  modalCloseButton: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#F7FAFC',
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    color: '#E53E3E',
    fontSize: 16,
    fontWeight: '600',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  loginText: {
    color: '#718096',
  },
  loginLink: {
    color: '#E53E3E',
    fontWeight: '600',
  },
  errorText: {
    color: '#E53E3E',
    marginBottom: 16,
    textAlign: 'center',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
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
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  attribution: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.8,
  },
});