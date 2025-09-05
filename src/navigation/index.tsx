import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Platform, Text } from "react-native";
import HomeScreen from "../screen/homeScreen";
import SplashScreen from "../screen/splashScreen";
import { TabBar } from "./tabBar";
import FONTS from "../config/fonts";
import { moderateScale } from "react-native-size-matters";
import { COLOR } from "../config/colors";

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const TabNavigation = () => {
  return (
    <Tabs.Navigator
      initialRouteName="Home"
      screenOptions={({ route }: any) => ({
        tabBarPosition: "bottom",
        headerTitleAlign: "left",
        tabBarInactiveTintColor: "#fff",
        tabBarActiveTintColor: "#000",
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopWidth: 0,
          shadowColor: "#000",
          shadowRadius: 6,
          height: Platform.OS === "ios" ? 80 : 75,
          paddingTop: 6,
          shadowOpacity: 0,
          elevation: 0,
          borderBottomWidth: 0,
        },
        tabBarLabel: ({ focused }:any) => (
            <Text
              style={{
                fontSize: moderateScale(11),
                fontFamily: focused ? FONTS.Bold : FONTS.Medium,
                color: focused ? COLOR.primary : "#584B0173",
              }}
            >
              {route.name}
            </Text>
          ),
        tabBarIcon: ({ focused, color, size }: any) => {
          return TabBar(route, focused, color, size);
        },
      })}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
    </Tabs.Navigator>
  );
};

const AppNavigation = () => {
  return (
    <Stack.Navigator initialRouteName="Splash">
      <Stack.Screen
        name="Home"
        component={TabNavigation}
        options={{ headerShown: false, navigationBarColor: "#fff" }}
      />
      <Stack.Screen
        name="Splash"
        component={SplashScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

export default AppNavigation;
