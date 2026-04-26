import React, { useEffect, useRef, useContext } from 'react';
import {
  View,
  ActivityIndicator,
  Animated,
  StyleSheet,
  StatusBar,
  LogBox,
  TouchableOpacity,
  Dimensions,
  Text
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

// --- State & Theme ---
import { AuthProvider, AuthContext } from './src/authState';
import { theme } from './src/theme';

// --- Screen Imports ---
import Login from './src/screens/LoginScreen';
import Home from './src/screens/Home';
import Profile from './src/screens/Profile';
import LiveCampaignFeed from './src/screens/LiveCampaignFeed';
import EventDetails from './src/screens/EventDetails';
import CreatorProfile from './src/screens/CreatorProfile';
import StudioDetails from './src/screens/StudioDetails';
import CampaignDetailsScreen from './src/screens/CampaignDetailsScreen';
import CreateEvent from './src/screens/CreateEvent';
import CreateStudio from './src/screens/CreateStudio';
import CreateCampaign from './src/screens/CreateCampaign';
import AllEvents from './src/screens/AllEvents';
import AllCreators from './src/screens/AllCreators';
import AllStudios from './src/screens/AllStudios';
import AllMedia from './src/screens/AllMedia';
import Media from './src/screens/Media';
import MediaDetails from './src/screens/MediaDetails';
import MagazineCategory from './src/screens/MagazineCategory';
import MagazineDetails from './src/screens/MagazineDetails';
LogBox.ignoreLogs(['Sending `onAnimatedValueUpdate`']);

const { width } = Dimensions.get('window');
const TAB_BAR_WIDTH = width - 40;
const TAB_WIDTH = TAB_BAR_WIDTH / 3;

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

interface TabIconProps {
  name: any;
  focused: boolean;
  color: string;
  label: string;
  isLive?: boolean;
}

const LiveTabIcon = ({ color, focused }: { color: string; focused: boolean }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const darkerGold = '#F6B100';

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.4, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <View style={styles.iconCenter}>
      <Animated.View
        style={[
          styles.liveRing,
          {
            transform: [{ scale: pulseAnim }],
            opacity: focused ? 0.7 : 0.2,
            borderColor: darkerGold
          }
        ]}
      />
      <Ionicons
        name={focused ? "radio" : "radio-outline"}
        size={25}
        color={focused ? darkerGold : color}
      />
    </View>
  );
};

const TabIcon = ({ name, focused, color, label, isLive = false }: TabIconProps) => {
  const iconScale = useRef(new Animated.Value(1)).current;
  const textOpacity = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(iconScale, {
        toValue: focused ? 1.15 : 1,
        friction: 4,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(textOpacity, {
        toValue: focused ? 1 : 0.6,
        duration: 200,
        useNativeDriver: true,
      })
    ]).start();
  }, [focused]);

  return (
    <View style={styles.tabItemInner}>
      <Animated.View style={{ transform: [{ scale: iconScale }] }}>
        {isLive ? (
          <LiveTabIcon color={color} focused={focused} />
        ) : (
          <Ionicons
            name={focused ? name : `${name}-outline`}
            size={22}
            color={color}
          />
        )}
      </Animated.View>
      <Animated.Text style={[
        styles.tabLabel,
        { color: color, opacity: textOpacity, fontWeight: focused ? '700' : '500' }
      ]}>
        {label}
      </Animated.Text>
    </View>
  );
};

const CustomTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const { token } = useContext(AuthContext); // Access token from AuthContext
  const translateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (state?.index !== undefined) {
      Animated.spring(translateX, {
        toValue: state.index * TAB_WIDTH,
        friction: 8,
        tension: 45,
        useNativeDriver: true,
      }).start();
    }
  }, [state.index]);

  if (!state || !state.routes) return null;

  return (
    <View style={styles.tabBarContainer}>
      <Animated.View
        style={[
          styles.slidingPill,
          {
            width: TAB_WIDTH - 15,
            transform: [{ translateX: Animated.add(translateX, 7.5) }]
          }
        ]}
      />

      {state.routes.map((route, index) => {
        const isFocused = state.index === index;

        const onPress = () => {
          // --- STRICT LOGIN WALL LOGIC ---
          // Check if the target route is 'Live Campaign' and if token is missing
          if (route.name === 'Live Campaign' && !token) {
            navigation.navigate('Login');
            return;
          }

          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        let iconName: any = 'home';
        let label = 'Home';

        if (route.name === 'Profile') {
          iconName = 'person';
          label = 'Profile';
        }
        if (route.name === 'Live Campaign') {
          iconName = 'radio';
          label = 'Live';
        }

        const activeColor = theme?.colors?.primary || '#F6B100';
        const inactiveColor = '#9CA3AF';

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            activeOpacity={0.8}
            style={styles.tabItem}
          >
            <TabIcon
              name={iconName}
              focused={isFocused}
              color={isFocused ? activeColor : inactiveColor}
              label={label}
              isLive={route.name === 'Live Campaign'}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

function Tabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={Home} />
      <Tab.Screen name="Live Campaign" component={LiveCampaignFeed} />
      <Tab.Screen name="Profile" component={Profile} />
    </Tab.Navigator>
  );
}

// ... Root() and App() functions remain exactly as you have them ...
function Root() {
  const { token, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme?.colors?.primary || '#000'} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Tabs" component={Tabs} />
      {!token ? (
        <Stack.Group>
          <Stack.Screen name="Login" component={Login} />
          <Stack.Screen name="AllEvents" component={Login} />
          <Stack.Screen name="AllCreators" component={Login} />
          <Stack.Screen name="AllStudios" component={Login} />
          <Stack.Screen name="AllMedia" component={Login} />
          <Stack.Screen name="Media" component={Login} />
          <Stack.Screen name="MediaDetails" component={Login} />
          <Stack.Screen name="MagazineCategory" component={Login} />
          <Stack.Screen name="MagazineDetails" component={Login} />
          <Stack.Screen name="EventDetails" component={Login} />
          <Stack.Screen name="CreatorProfile" component={Login} />
          <Stack.Screen name="StudioDetails" component={Login} />
          <Stack.Screen name="CampaignDetails" component={Login} />
        </Stack.Group>
      ) : (
        <Stack.Group>
          <Stack.Screen name="AllEvents" component={AllEvents} />
          <Stack.Screen name="AllCreators" component={AllCreators} />
          <Stack.Screen name="AllStudios" component={AllStudios} />
          <Stack.Screen name="AllMedia" component={AllMedia} />
          <Stack.Screen name="Media" component={Media} />
          <Stack.Screen name="MediaDetails" component={MediaDetails} />
          <Stack.Screen name="MagazineCategory" component={MagazineCategory} />
          <Stack.Screen name="MagazineDetails" component={MagazineDetails} />
          <Stack.Screen name="EventDetails" component={EventDetails} />
          <Stack.Screen name="CreatorProfile" component={CreatorProfile} />
          <Stack.Screen name="StudioDetails" component={StudioDetails} />
          <Stack.Screen name="CampaignDetails" component={CampaignDetailsScreen} />
          <Stack.Screen name="CreateCampaign" component={CreateCampaign} />
          <Stack.Screen name="CreateEvent" component={CreateEvent} />
          <Stack.Screen name="CreateStudio" component={CreateStudio} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <NavigationContainer>
        <Root />
      </NavigationContainer>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  tabBarContainer: {
    bottom: 15,
    flexDirection: 'row',
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    width: TAB_BAR_WIDTH,
    height: 75, // Increased height for labels
    borderRadius: 35,
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    zIndex: 2,
  },
  tabItemInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
  },
  tabLabel: {
    fontSize: 12,
    marginTop: 5,
  },
  slidingPill: {
    position: 'absolute',
    height: 60, // Increased height to cover icon + text
    backgroundColor: '#F3F4F6',
    borderRadius: 28,
    zIndex: 1,
    top: 7,
  },
  iconCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveRing: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 40,
    borderWidth: 2,
  },
});