import { StyleSheet } from "react-native";
import { moderateScale, scale } from "react-native-size-matters";
import FONTS from "../config/fonts";
import { COLOR } from "../config/colors";

const styles = StyleSheet.create({
  headerGreeting: {
    fontSize: moderateScale(12),
    fontFamily: FONTS.Regular,
    color: COLOR.textSecondary,
  },
  headerName: {
    fontSize: moderateScale(14),
    fontFamily: FONTS.SemiBold,
    color: COLOR.textSecondary,
  },
  headerStackName: {
    fontSize: moderateScale(14),
    fontFamily: FONTS.SemiBold,
    color: COLOR.textSecondary,
  },
  notificationIcon: {
    padding: scale(10),
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 100,
  },
  profileIcon: {
    width: scale(35),
    height: scale(35),
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
    marginRight: scale(10),
  },
  profileStackIcon: {
    padding: scale(6), // Adjust as needed
    borderRadius: 8,
    // marginRight:-30
  },
  welcomeTxt: {
    fontFamily: FONTS.Regular,
    fontSize: moderateScale(10),
    color: COLOR.darkGrey,
  },
  Tab: {
    alignItems: "center",
    justifyContent: "center",
    // opacity:0.6
  },
  activeTab: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E1D9CC",
    borderRadius: 50,
    height: moderateScale(30),
    width: moderateScale(50),
    marginBottom: scale(10),
    marginTop: scale(5),
  },
  imgProfile: {
    width: scale(42),
    height: scale(42),
    backgroundColor: COLOR.border,
    borderRadius: 99,
  },
  flexRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  tagIcon: {
    width: scale(20),
    height: scale(20),
  },
});
export default styles;
