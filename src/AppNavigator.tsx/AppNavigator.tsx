import React, { useContext, useRef, useEffect } from 'react';
import { View, ActivityIndicator, Animated, StyleSheet, LogBox } from 'react-native';
import { NavigationContainer } from '@react-navigation/native'; // Keep this if this is your root file
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

// --- CONTEXT ---
import { AuthProvider, AuthContext } from '../authState';
import { theme } from '../theme';

// --- SCREENS: Auth ---
import Login from '../screens/LoginScreen';

// --- SCREENS: Main Tabs ---
import Home from '../screens/Home';
import Profile from '../screens/Profile'; 
import LiveCampaignFeed from '../screens/LiveCampaignFeed'; 

// --- SCREENS: Details (Public) ---
import EventDetails from '../screens/EventDetails';
import CreatorProfile from '../screens/CreatorProfile';
import StudioDetails from '../screens/StudioDetails';
import CampaignDetails from '../screens/CampaignDetailsScreen'; // 🟢 REQUIRED for View Details

// --- SCREENS: Creation (Protected) ---
import CreateEvent from '../screens/CreateEvent'; 
import CreateStudio from '../screens/CreateStudio';
import CreateCampaign from '../screens/CreateCampaign'; // 🟢 REQUIRED for Add Button

// --- SCREENS: Lists ---
import AllEvents from '../screens/AllEvents';
import AllCreators from '../screens/AllCreators';
import AllStudios from '../screens/AllStudios';
import AllMedia from '../screens/AllMedia';

// Ignore specific animation warnings
LogBox.ignoreLogs(['Sending `onAnimatedValueUpdate`']);

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

/**
 * --- CUSTOM PULSING ICON FOR LIVE CAMPAIGN ---
 */
function LiveTabIcon({ color, focused }: { color: string; focused: boolean }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scaleAnim, { toValue: 1.6, duration: 1200, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 1, duration: 0, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(opacityAnim, { toValue: 0, duration: 1200, useNativeDriver: true }),
          Animated.timing(opacityAnim, { toValue: 1, duration: 0, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.iconContainer}>
      <Animated.View
        style={[
          styles.liveRing,
          {
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
            borderColor: '#FFB800',
          },
        ]}
      />
      <Ionicons 
        name={focused ? "radio" : "radio-outline"} 
        size={24} 
        color={focused ? '#FFB800' : color} 
      />
    </View>
  );
}

/**
 * --- BOTTOM TABS ---
 */
function BottomTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tab.Screen 
        name="HomeTab" 
        component={Home} 
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={22} color={color} />
          ),
        }}
      />
      
      <Tab.Screen 
        name="LiveCampaign" 
        component={LiveCampaignFeed} 
        options={{
          tabBarLabel: 'Live',
          tabBarLabelStyle: { color: '#FFB800', fontWeight: '700', fontSize: 10 },
          tabBarIcon: ({ color, focused }) => (
            <LiveTabIcon color={color} focused={focused} />
          ),
        }}
      />
      
      <Tab.Screen 
        name="ProfileTab" 
        component={Profile} 
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={22} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

/**
 * --- MAIN NAVIGATOR ---
 */
export default function AppNavigator() {
  const { token, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFB800" />
      </View>
    );
  }

  return (
    <Stack.Navigator 
      initialRouteName="Tabs"
      screenOptions={{ 
        headerShown: false, 
        animation: 'slide_from_right' 
      }}
    >
      {/* 1. PUBLIC SCREENS */}
      <Stack.Screen name="Tabs" component={BottomTabs} />
      
      {/* List Pages */}
      <Stack.Screen name="AllEvents" component={AllEvents} />
      <Stack.Screen name="AllCreators" component={AllCreators} />
      <Stack.Screen name="AllStudios" component={AllStudios} />
      <Stack.Screen name="AllMedia" component={AllMedia} />

      {/* Details Pages */}
      <Stack.Screen name="EventDetails" component={EventDetails} />
      <Stack.Screen name="CreatorProfile" component={CreatorProfile} />
      <Stack.Screen name="StudioDetails" component={StudioDetails} />
      
      {/* 🟢 REGISTER CAMPAIGN DETAILS (Fixes "Event not found" on click) */}
      <Stack.Screen name="CampaignDetails" component={CampaignDetails} />

      {/* 2. AUTH LOGIC */}
      {!token ? (
        // --- GUEST STACK ---
        <Stack.Screen name="Login" component={Login} />
      ) : (
        // --- PROTECTED STACK ---
        <>
          {/* 🟢 REGISTER CREATE CAMPAIGN (Fixes "Not handled by navigator" on add) */}
          <Stack.Screen name="CreateCampaign" component={CreateCampaign} />
          
          {/* CreateEvent is kept if you use it elsewhere, but the Feed FAB uses CreateCampaign */}
          <Stack.Screen name="CreateEvent" component={CreateEvent} /> 
          
          <Stack.Screen name="CreateStudio" component={CreateStudio} /> 
        </>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    backgroundColor: '#fff'
  },
  iconContainer: {
    alignItems: 'center', 
    justifyContent: 'center'
  },
  liveRing: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignSelf: 'center',
  },
  tabBar: {
    height: 64, 
    paddingBottom: 10, 
    paddingTop: 8,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6'
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 2
  }
});