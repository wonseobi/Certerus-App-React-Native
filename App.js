import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useEffect, useRef, useState } from 'react';
import SecureAuth from './src/helpers/secureAuth';
// Import external screens
import LogInScreen from './src/screens/log_in_screen';
// import ControlPanel from './src/screens/controlpanel';
// import HomeScreen from './src/screens/homescreen';
// import ProfileScreen from './src/screens/profile';

const Stack = createStackNavigator();

export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigationRef = useRef();

  useEffect(() => {
    const initializeApp = async () => {
      const isAuthenticated = await SecureAuth.checkAuth();
      setInitialRoute(isAuthenticated ? 'Home' : 'Login');
      
      setLoading(false);
    };

    initializeApp();
  }, []);

  if (loading) return null; 

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LogInScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen 
          name="ControlPanel" 
          component={ControlPanel} 
        />
        <Stack.Screen name="Profile" component={ProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
