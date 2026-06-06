import React from "react";
import { Platform, View, Text, Pressable, ViewStyle } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator, BottomTabBarButtonProps } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../context/AppContext";
import LoginScreen from "../screens/LoginScreen";
import DashboardScreen from "../screens/DashboardScreen";
import OrientationTestScreen from "../screens/OrientationTestScreen";
import ChatScreen from "../screens/ChatScreen";
import RoadmapScreen from "../screens/RoadmapScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import { shadowStyle } from "../utils/theme";
import { RootStackParamList } from "../types";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

function TabButton({ children, onPress, accessibilityState, ...rest }: BottomTabBarButtonProps) {
  const { theme } = useApp();
  const focused = accessibilityState?.selected;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 52,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        backgroundColor: focused ? theme.primary : "transparent",
        transform: [{ scale: pressed ? 0.95 : 1 }],
      })}
    >
      {children}
    </Pressable>
  );
}

function MainTabs() {
  const { theme, unreadCount } = useApp();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          left: 12,
          right: 12,
          bottom: Platform.OS === "android" ? 12 : 24,
          flexDirection: "row",
          gap: 4,
          borderRadius: 24,
          padding: 8,
          paddingBottom: 8,
          borderWidth: 1,
          height: 68,
          backgroundColor: theme.surface,
          borderColor: theme.border,
          ...shadowStyle(theme),
        } as ViewStyle,
        tabBarActiveTintColor: "#fff",
        tabBarInactiveTintColor: theme.muted,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "900",
        },
        tabBarButton: (props) => <TabButton {...props} />,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: "Accueil",
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? "grid" : "grid-outline"} size={20} color={focused ? "#fff" : color} />
          ),
        }}
      />
      <Tab.Screen
        name="Test"
        component={OrientationTestScreen}
        options={{
          tabBarLabel: "Test",
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? "options" : "options-outline"} size={20} color={focused ? "#fff" : color} />
          ),
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          tabBarLabel: "Chat",
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? "chatbubble-ellipses" : "chatbubble-ellipses-outline"} size={20} color={focused ? "#fff" : color} />
          ),
        }}
      />
      <Tab.Screen
        name="Roadmap"
        component={RoadmapScreen}
        options={{
          tabBarLabel: "Roadmap",
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? "map" : "map-outline"} size={20} color={focused ? "#fff" : color} />
          ),
        }}
      />
      <Tab.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          tabBarLabel: "Alertes",
          tabBarIcon: ({ focused, color }) => (
            <View>
              <Ionicons
                name={focused ? "notifications" : "notifications-outline"}
                size={20}
                color={focused ? "#fff" : color}
              />
              {unreadCount > 0 && (
                <View
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -6,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: 3,
                    backgroundColor: theme.danger,
                  }}
                >
                  <Text style={{ color: "#fff", fontWeight: "900", fontSize: 9 }}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { token } = useApp();

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!token ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <Stack.Screen name="Main" component={MainTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
