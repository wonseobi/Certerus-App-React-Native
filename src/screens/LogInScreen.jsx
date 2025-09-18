// eas build -p android --profile preview
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import SecureAuth from '../helpers/secureAuth';
import SecureApiService, {
  AuthenticationError,
  NetworkError,
  SecurityError,
  ValidationError
} from '../services/secureApiService';
import styles from '../styles/log_in_screen';

export default function LoginScreen() {
  // Navigation
  const navigation = useNavigation();

  // States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [messageColor, setMessageColor] = useState('red');
  const [isLoading, setIsLoading] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const logoAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  // Remove token on screen focus
  // useFocusEffect(useCallback(() => { removeToken(); }, []));

  useEffect(() => {
    runIntroAnimations();
    logStoredToken();
  }, []);

  const runIntroAnimations = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
      Animated.timing(logoAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
    ]).start();
  };

  const logStoredToken = async () => {
    const token = await SecureAuth.getToken();
    console.log('Stored Token:', token ? 'Token exists' : 'No token found');
  };

  const showMessage = (text, color) => {
    setMessage(text);
    setMessageColor(color);
  };

  const animateButton = () => {
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
  };

  const handleLogin = async () => {
    // Clear any previous messages
    setMessage('');
    
    // Basic validation
    if (!email?.trim() || !password) {
      return showMessage('Se requieren ambos campos', '#ef4444');
    }

    setIsLoading(true);
    animateButton();

    try {
      // Use secure API service for login
      const response = await SecureApiService.login(email, password);
      
      if (response.token) {
        await handleSuccessfulLogin(response.token, response);
      } else {
        showMessage('No se recibió token de autenticación', '#ef4444');
      }
    } catch (error) {
      console.error('Login error:', error);
      
      // Handle different types of errors with user-friendly messages
      if (error instanceof ValidationError) {
        showMessage(error.message, '#ef4444');
      } else if (error instanceof AuthenticationError) {
        showMessage('Credenciales incorrectas. Verifica tu email y contraseña.', '#ef4444');
      } else if (error instanceof SecurityError) {
        if (error.code === 'ACCOUNT_LOCKED') {
          showMessage(error.message, '#ef4444');
        } else {
          showMessage('Error de seguridad. Intenta más tarde.', '#ef4444');
        }
      } else if (error instanceof NetworkError) {
        if (error.code === 'TIMEOUT') {
          showMessage('Tiempo de espera agotado. Verifica tu conexión.', '#ef4444');
        } else {
          showMessage('Error de conexión. Verifica tu internet.', '#ef4444');
        }
      } else {
        showMessage('Error inesperado. Intenta de nuevo.', '#ef4444');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuccessfulLogin = async (token, loginResponse) => {
    try {
      // Store token securely
      const tokenStored = await SecureAuth.storeToken(token);
      
      if (!tokenStored) {
        return showMessage('Error al guardar la sesión', '#ef4444');
      }

      console.log('Token stored securely');

      // Fetch and store user profile data
      try {
        const userInfo = await SecureApiService.getProfile();
        
        if (userInfo) {
          console.log('Raw user info from API:', JSON.stringify(userInfo, null, 2));
          const userDataStored = await SecureAuth.storeUserData(userInfo);
          if (userDataStored) {
            console.log('User profile data stored securely');
          }
        }
      } catch (profileError) {
        console.warn('Failed to fetch user profile:', profileError);
        // Continue with login even if profile fetch fails
      }

      showMessage('Login exitoso', '#10b981');

      // Clear sensitive data from component state
      setEmail('');
      setPassword('');

      // Navigate to home screen with stack reset
      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Home' }],
        });
      }, 1000);

    } catch (error) {
      console.error('Login success handling failed:', error);
      showMessage('Error al completar el login', '#ef4444');
    }
  };

  // UI Rendering
  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : -150}
        enabled
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView 
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
        {/* Background */}
        <LinearGradient
          colors={['#f8fafc', '#e2e8f0']}
          style={styles.gradientBackground}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        />

        {/* Floating Decorations */}
        <Animated.View style={[styles.floatingCircle1, { opacity: logoAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.3] }) }]} />
        <Animated.View style={[styles.floatingCircle2, { opacity: logoAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.2] }) }]} />

        {/* Login Content */}
        <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          {/* Logo and Title */}
          <Animated.View style={[styles.logoContainer, {
            transform: [{ scale: logoAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
          }]}>
            <View style={styles.logoWrapper}>
              <Image source={require('../assets/logo.png')} style={styles.logo} />
            </View>
            <Text style={styles.welcomeTitle}>¡Hola!</Text>
            <Text style={styles.welcomeSubtitle}>Bienvenido a Mi Certerus</Text>
          </Animated.View>

          {/* Login Form */}
          <View style={styles.formContainer}>
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>Inicia tu sesión</Text>
              <View style={styles.titleUnderline} />
            </View>

            {/* Email Input */}
            <View style={styles.inputContainer}>
              <Icon name="email-outline" size={20} color="#6b7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ingresa tu correo"
                placeholderTextColor="#9ca3af"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <Icon name="lock-outline" size={20} color="#6b7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Contraseña"
                placeholderTextColor="#9ca3af"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                <Icon name={showPassword ? 'eye' : 'eye-off'} size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {/* Message */}
            {message && (
              <Animated.View style={styles.messageContainer}>
                <Text style={[styles.messageText, { color: messageColor }]}>{message}</Text>
              </Animated.View>
            )}

            {/* Login Button */}
            <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
              <TouchableOpacity
                style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
                onPress={handleLogin}
                disabled={isLoading}
              >
                <LinearGradient
                  colors={isLoading ? ['#9ca3af', '#6b7280'] : ['#ff6900', '#ff8400']}
                  style={styles.buttonGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.buttonText}>
                    {isLoading ? 'Cargando...' : 'Iniciar Sesión'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            {/* Forgot Password */}
            <TouchableOpacity style={styles.forgotPassword} onPress={() => Linking.openURL('https://mi.certerus.com/submitticket.php?step=2&deptid=9')}>
              <Text style={styles.forgotPasswordText}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </>
  );
}
