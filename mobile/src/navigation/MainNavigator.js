import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/home/HomeScreen';
import HistoryScreen from '../screens/history/HistoryScreen';
import RankingScreen from '../screens/ranking/RankingScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Tab = createBottomTabNavigator();

export default function MainNavigator() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#176B5B',
      tabBarInactiveTintColor: '#84918A',
      tabBarLabelStyle: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
      // Keep the complete tab hit area above Android's 3-button / gesture navigation bar.
      tabBarStyle: { height: 58 + bottomInset, paddingTop: 6, paddingBottom: bottomInset, borderTopColor: '#E7ECE8', backgroundColor: '#FFFFFF', elevation: 0 },
      tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 19, fontWeight: '700' }}>•</Text>,
    }}>
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: 'Trang chủ', tabBarLabel: 'Trang chủ', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20, fontWeight: '600' }}>⌂</Text> }} />
      <Tab.Screen name="HistoryTab" component={HistoryScreen} options={{ title: 'Lịch sử', tabBarLabel: 'Lịch sử', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 19, fontWeight: '600' }}>◷</Text> }} />
      <Tab.Screen name="RankingTab" component={RankingScreen} options={{ title: 'Xếp hạng', tabBarLabel: 'Xếp hạng', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18, fontWeight: '600' }}>★</Text> }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Hồ sơ', tabBarLabel: 'Hồ sơ', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18, fontWeight: '600' }}>●</Text> }} />
    </Tab.Navigator>
  );
}
