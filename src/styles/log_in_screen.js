import { Dimensions, StyleSheet } from 'react-native';

const { width, height } = Dimensions.get('window');

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc', // Fallback background
  },
  
  gradientBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },

  // Floating background elements
  floatingCircle1: {
    position: 'absolute',
    width: width * 0.7,
    height: width * 0.7,
    borderRadius: width * 0.35,
    backgroundColor: '#ff6900', // Orange circle
    top: -width * 0.35,
    right: -width * 0.35,
  },

  floatingCircle2: {
    position: 'absolute',
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
    backgroundColor: '#1e3a8a', // Navy blue circle
    bottom: -width * 0.4,
    left: -width * 0.4,
  },

  // Main content
  content: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
  },

  // Logo section
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 20,
  },

  logoWrapper: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },

  logo: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
  },

  welcomeTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#1e3a8a', // Navy blue
    marginBottom: 5,
    textAlign: 'center',
  },

  welcomeSubtitle: {
    fontSize: 18,
    color: '#64748b', // Slate gray
    textAlign: 'center',
    fontWeight: '500',
  },

  // Form container
  formContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 15,
  },

  formHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },

  formTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1e3a8a', // Navy blue
    marginBottom: 10,
  },

  titleUnderline: {
    width: 50,
    height: 4,
    backgroundColor: '#ff6900', // Orange
    borderRadius: 2,
  },

  // Input styles
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 2,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },

  inputIcon: {
    marginRight: 12,
    color: '#64748b',
  },

  input: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
    paddingVertical: 18,
    fontWeight: '500',
  },

  eyeIcon: {
    padding: 8,
  },

  // Message styles
  messageContainer: {
    marginBottom: 20,
    paddingHorizontal: 8,
  },

  messageText: {
    fontSize: 15,
    textAlign: 'center',
    fontWeight: '600',
  },

  // Button styles
  loginButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#ff6900',
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },

  loginButtonDisabled: {
    shadowOpacity: 0.1,
    elevation: 3,
  },

  buttonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },

  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // Forgot password
  forgotPassword: {
    alignItems: 'center',
    paddingVertical: 12,
  },

  forgotPasswordText: {
    color: '#64748b',
    fontSize: 15,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
});