import React, { JSX } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Alert, 
  Image, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { AuthContext, verifyOtp, } from '../authState'; 
import { theme } from '../theme';
import { Ionicons } from '@expo/vector-icons';

export default function Login(): JSX.Element {
  const { login } = React.useContext(AuthContext);
  const [step, setStep] = React.useState<'phone' | 'otp'>('phone');
  
  const [phone, setPhone] = React.useState('');
  const [otp, setOtp] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const cleanPhone = (val: string) => val.replace(/[^\d]/g, '');

  const onRequest = async () => {
    const sanitizedPhone = cleanPhone(phone);
    if (sanitizedPhone.length < 10) {
      return Alert.alert('Invalid Number', 'Please enter a valid phone number.');
    }

    try {
      setLoading(true);
      //await requestOtp(sanitizedPhone); 
      setStep('otp');
      Alert.alert('OTP Sent', 'For testing, use 1234');
    } catch (e: any) {
      Alert.alert('Request Failed', e?.message ?? 'Could not send OTP');
    } finally {
      setLoading(false);
    }
  };

  const onVerify = async () => {
    if (otp.length < 4) return Alert.alert('Incomplete', 'Enter the 4-digit OTP');

    try {
      setLoading(true);
      const res = await verifyOtp(cleanPhone(phone), otp);
      await login(res.token, res.user);
    } catch (e: any) {
      Alert.alert('Verification Failed', e?.message ?? 'Invalid code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView 
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }} 
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerSection}>
            <View style={styles.logoWrapper}>
              <Image
                source={require('../../assets/logo.png')} 
                style={styles.logo}
              />
            </View>
          </View>

          <View style={styles.content}>
            <Text style={styles.welcomeText}>
              {step === 'phone' ? 'Welcome' : 'Verification'}
            </Text>

            {step === 'phone' ? (
              <View style={styles.inputGroup}>
                <View style={styles.inputWrapper}>
                  <Ionicons name="call-outline" size={20} color="#6B7280" />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholder="+91 95500 00000"
                    placeholderTextColor="#9CA3AF"
                    maxLength={10}
                    style={styles.textInput}
                  />
                </View>

                <TouchableOpacity 
                  onPress={onRequest} 
                  activeOpacity={0.8}
                  disabled={loading}
                  style={styles.mainButton}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Get OTP</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>OTP Code</Text>
                <View style={styles.otpContainer}>
                  <TextInput 
                    value={otp} 
                    onChangeText={setOtp} 
                    keyboardType="number-pad" 
                    maxLength={4}
                    placeholder="0000" 
                    placeholderTextColor="#E5E7EB"
                    style={styles.otpInput} 
                  />
                </View>

                <TouchableOpacity 
                  onPress={onVerify} 
                  activeOpacity={0.8}
                  disabled={loading}
                  style={[styles.mainButton, { backgroundColor: '#10B981' }]}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Verify & Continue</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity 
                  onPress={() => { setStep('phone'); setOtp(''); }} 
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>Edit Phone Number</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Copyright Section */}
          <View style={styles.footer}>
            <Text style={styles.copyrightText}>
              © 2025 Bee Echoo. All rights reserved.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerSection: {
    paddingTop: 100, 
    paddingBottom: 80, 
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderBottomLeftRadius: 50,
    borderBottomRightRadius: 50,
  },
  logoWrapper: {
    width: 250,
    height: 250,
    backgroundColor: '#fff',
    borderRadius: 125,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 15,
  },
  logo: {
    width: 200,
    height: 200,
    resizeMode: 'contain',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  welcomeText: {
    fontSize: 25,
    fontWeight: '700',
    color: '#111827', 
    marginBottom: 5,
  },
  inputGroup: {
    width: '100%',
    marginTop: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 15,
    marginLeft: 4,
    marginTop: 10, 
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 60,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  textInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  otpContainer: {
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 20,
  },
  otpInput: {
    fontSize: 32,
    fontWeight: '900',
    color: theme.colors.primary,
    letterSpacing: 20,
    textAlign: 'center',
    width: '100%',
  },
  mainButton: {
    backgroundColor: theme.colors.primary,
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  secondaryButton: {
    marginTop: 20,
    padding: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: theme.colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    marginTop: 'auto',
    paddingVertical: 20,
    alignItems: 'center',
  },
  copyrightText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
});