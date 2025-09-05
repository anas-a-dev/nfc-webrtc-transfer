import { View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import styles from "./styles";
import { scale } from "react-native-size-matters";
export const TabBar = (route: any, focused: any, color: any, size: any) => {
  var Icon;
  if (route.name === "Home") {
    Icon = (
      <View style={focused ? styles.activeTab : styles.Tab}>
        <Ionicons
          name={focused ? "home" : "home-outline"}
          color={!focused ? "#584B0173" : color}
          size={scale(18)}
        />
      </View>
    );
  } else if (route.name === "Report") {
    Icon = (
      <View style={focused ? styles.activeTab : styles.Tab}>
        <Ionicons
          name={focused ? "document-text" : "document-text-outline"}
          color={!focused ? "#584B0173" : color}
          size={scale(18)}
        />
      </View>
    );
  } else if (route.name === "Profile") {
    Icon = (
      <View style={focused ? styles.activeTab : styles.Tab}>
        <Ionicons
          name={focused ? "person" : "person-outline"}
          color={!focused ? "#584B0173" : color}
          size={scale(18)}
        />
      </View>
    );
  } else if (route.name === "IncidentMediaUpload") {
    Icon = (
      <View style={focused ? styles.activeTab : styles.Tab}>
        <Ionicons
          name={focused ? "camera" : "camera-outline"}
          color={!focused ? "#584B0173" : color}
          size={scale(18)}
        />
      </View>
    );
  }
  return Icon;
};
