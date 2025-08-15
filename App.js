import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather, MapPin, Clock, User, LogOut, X, Search, Star, PlusCircle } from 'lucide-react-native';

// --- MOCK FIREBASE & DATA ---
// In a real app, this would be replaced with actual Firebase SDK calls.
// We are simulating the database and authentication for learning purposes.

const mockDatabase = {
  queues: {
    'place_id_1': {
      venue_name: 'Downtown Bank Branch',
      address: '123 Main St, Anytown, USA',
      category: 'Bank',
      location: { lat: 34.0522, lng: -118.2437 },
      reports: [
        { userId: 'user_a', reported_wait: 15, timestamp: Date.now() - 60000 * 5 }, // 5 mins ago
        { userId: 'user_b', reported_wait: 20, timestamp: Date.now() - 60000 * 10 }, // 10 mins ago
      ],
    },
    'place_id_2': {
      venue_name: 'City Center Cafe',
      address: '456 Oak Ave, Anytown, USA',
      category: 'Cafe',
      location: { lat: 34.0550, lng: -118.2450 },
      reports: [
        { userId: 'user_c', reported_wait: 5, timestamp: Date.now() - 60000 * 2 }, // 2 mins ago
      ],
    },
    'place_id_3': {
        venue_name: 'General Hospital ER',
        address: '789 Pine Ln, Anytown, USA',
        category: 'Hospital',
        location: { lat: 34.0500, lng: -118.2500 },
        reports: [
            { userId: 'user_d', reported_wait: 120, timestamp: Date.now() - 60000 * 30 },
            { userId: 'user_e', reported_wait: 135, timestamp: Date.now() - 60000 * 45 },
        ],
    },
    'place_id_4': {
        venue_name: 'DMV Office',
        address: '101 Gov Plaza, Anytown, USA',
        category: 'Government',
        location: { lat: 34.0480, lng: -118.2480 },
        reports: [
            { userId: 'user_f', reported_wait: 60, timestamp: Date.now() - 60000 * 15 },
        ],
    },
  },
  users: {
    'user_xyz': {
      email: 'test@test.com',
      favorites: ['place_id_1'],
    },
  },
};

// --- HELPER FUNCTIONS ---

/**
 * Calculates the average wait time from a list of reports.
 * In a real app, this logic might live in a cloud function for efficiency.
 * @param {Array} reports - Array of report objects.
 * @returns {number} - The calculated average wait time in minutes.
 */
const calculateAverageWait = (reports) => {
  if (!reports || reports.length === 0) return 0;
  // Give more weight to more recent reports
  const now = Date.now();
  let totalWeightedWait = 0;
  let totalWeight = 0;

  reports.forEach(report => {
    const ageInMinutes = (now - report.timestamp) / 60000;
    const weight = Math.max(0.1, 1 / (ageInMinutes + 1)); // Prevents division by zero and gives recent reports higher weight
    totalWeightedWait += report.reported_wait * weight;
    totalWeight += weight;
  });

  return Math.round(totalWeightedWait / totalWeight);
};

// --- UI COMPONENTS ---

const CustomButton = ({ title, onPress, icon, variant = 'default' }) => (
  <TouchableOpacity
    style={[styles.button, variant === 'outline' ? styles.buttonOutline : styles.buttonDefault]}
    onPress={onPress}
  >
    {icon}
    <Text style={[styles.buttonText, variant === 'outline' ? styles.buttonTextOutline : styles.buttonTextDefault]}>
      {title}
    </Text>
  </TouchableOpacity>
);

const QueueCard = ({ queue, onPress }) => {
  const averageWait = calculateAverageWait(queue.reports);
  const lastReportTime = queue.reports.length > 0 ? Math.round((Date.now() - queue.reports[0].timestamp) / 60000) : null;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{queue.venue_name}</Text>
        <View style={styles.cardCategory}>
            <Text style={styles.cardCategoryText}>{queue.category}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardInfoItem}>
          <Clock size={16} color="#4A5568" />
          <Text style={styles.cardInfoText}>{averageWait} min wait</Text>
        </View>
        <View style={styles.cardInfoItem}>
          <MapPin size={16} color="#4A5568" />
          <Text style={styles.cardInfoText}>{queue.address}</Text>
        </View>
      </View>
      {lastReportTime !== null && (
        <Text style={styles.cardFooter}>Last report: {lastReportTime} min ago</Text>
      )}
    </TouchableOpacity>
  );
};

const ReportModal = ({ visible, onClose, onSubmit }) => {
  const [waitTime, setWaitTime] = useState('');

  const handleSubmit = () => {
    const wait = parseInt(waitTime, 10);
    if (!isNaN(wait) && wait > 0) {
      onSubmit(wait);
      setWaitTime('');
      onClose();
    } else {
      alert('Please enter a valid wait time in minutes.');
    }
  };

  return (
    <Modal visible={visible} transparent={true} animationType="slide">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
            <X size={24} color="#4A5568" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Report Wait Time</Text>
          <Text style={styles.modalSubtitle}>How long is the current estimated wait?</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="e.g., 15"
            keyboardType="number-pad"
            value={waitTime}
            onChangeText={setWaitTime}
          />
          <CustomButton title="Submit Report" onPress={handleSubmit} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};


// --- SCREENS ---

const AuthScreen = ({ onAuth }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleAuth = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      if (email && password) {
        onAuth({ email, id: 'user_xyz' });
      } else {
        alert('Please enter email and password.');
      }
      setLoading(false);
    }, 1000);
  };

  return (
    <SafeAreaView style={styles.authContainer}>
        <View style={styles.authHeader}>
            <Feather name="clock" size={48} color="#4F46E5" />
            <Text style={styles.authTitle}>Universal Queue IQ</Text>
            <Text style={styles.authSubtitle}>Your time is valuable. Don't wait in line.</Text>
        </View>
        <View style={styles.authForm}>
            <Text style={styles.authFormTitle}>{isLogin ? 'Welcome Back' : 'Create Account'}</Text>
            <TextInput
                style={styles.input}
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
            />
            <TextInput
                style={styles.input}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />
            <CustomButton
                title={loading ? 'Loading...' : (isLogin ? 'Login' : 'Sign Up')}
                onPress={handleAuth}
                disabled={loading}
            />
        </View>
        <TouchableOpacity onPress={() => setIsLogin(!isLogin)} style={styles.toggleAuth}>
            <Text style={styles.toggleAuthText}>
                {isLogin ? "Don't have an account? Sign Up" : 'Already have an account? Login'}
            </Text>
        </TouchableOpacity>
    </SafeAreaView>
  );
};

const HomeScreen = ({ user, queues, onNavigate, onLogout }) => {
    const [searchTerm, setSearchTerm] = useState('');
    
    const filteredQueues = Object.values(queues).filter(q => 
        q.venue_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.category.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Hello, {user.email.split('@')[0]}</Text>
                    <Text style={styles.headerSubtitle}>Find a queue near you</Text>
                </View>
                <TouchableOpacity onPress={onLogout}>
                    <LogOut size={24} color="#4A5568" />
                </TouchableOpacity>
            </View>
            
            <View style={styles.searchContainer}>
                <Search size={20} color="#9CA3AF" style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search by name or category (e.g., Bank)"
                    value={searchTerm}
                    onChangeText={setSearchTerm}
                />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContainer}>
                {filteredQueues.length > 0 ? (
                    filteredQueues.map((queue, index) => (
                        <QueueCard
                            key={index}
                            queue={queue}
                            onPress={() => onNavigate('QueueDetail', { queueId: Object.keys(queues)[index] })}
                        />
                    ))
                ) : (
                    <Text style={styles.noResultsText}>No queues found. Try a different search.</Text>
                )}
            </ScrollView>
        </SafeAreaView>
    );
};

const QueueDetailScreen = ({ queueId, queues, onNavigate, onReportSubmit }) => {
  const queue = queues[queueId];
  const [isModalVisible, setModalVisible] = useState(false);
  const averageWait = calculateAverageWait(queue.reports);

  if (!queue) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Queue not found!</Text>
        <CustomButton title="Back to Home" onPress={() => onNavigate('Home')} />
      </SafeAreaView>
    );
  }

  const handleReportSubmit = (waitTime) => {
    onReportSubmit(queueId, waitTime);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => onNavigate('Home')}>
            <Feather name="arrow-left" size={24} color="#4A5568" />
        </TouchableOpacity>
        <Text style={styles.detailHeaderTitle}>{queue.venue_name}</Text>
        <TouchableOpacity>
            <Star size={24} color="#CBD5E0" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.detailScrollContainer}>
        <View style={styles.detailCard}>
            <Text style={styles.detailWaitTime}>{averageWait}</Text>
            <Text style={styles.detailWaitLabel}>minutes estimated wait</Text>
            <Text style={styles.detailAddress}>{queue.address}</Text>
            <Text style={styles.detailCategory}>{queue.category}</Text>
        </View>

        <CustomButton
            title="Report Current Wait Time"
            onPress={() => setModalVisible(true)}
            icon={<PlusCircle size={20} color="#FFF" style={{ marginRight: 8 }} />}
        />
        
        <View style={styles.reportsSection}>
            <Text style={styles.reportsTitle}>Recent Reports</Text>
            {queue.reports.length > 0 ? (
                queue.reports.map((report, index) => (
                    <View key={index} style={styles.reportItem}>
                        <Text style={styles.reportText}>A user reported a {report.reported_wait} minute wait.</Text>
                        <Text style={styles.reportTimestamp}>
                            {Math.round((Date.now() - report.timestamp) / 60000)} mins ago
                        </Text>
                    </View>
                ))
            ) : (
                <Text style={styles.noReportsText}>No recent reports. Be the first!</Text>
            )}
        </View>

      </ScrollView>

      <ReportModal
        visible={isModalVisible}
        onClose={() => setModalVisible(false)}
        onSubmit={handleReportSubmit}
      />
    </SafeAreaView>
  );
};


// --- MAIN APP COMPONENT ---

export default function App() {
  const [user, setUser] = useState(null); // null if logged out, user object if logged in
  const [queues, setQueues] = useState(mockDatabase.queues);
  const [currentScreen, setCurrentScreen] = useState('Auth'); // 'Auth', 'Home', 'QueueDetail'
  const [screenParams, setScreenParams] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  // Simulate checking auth state on app start
  useEffect(() => {
    setTimeout(() => {
      // To test the app directly, you can set a user here:
      // setUser({ email: 'test@test.com', id: 'user_xyz' });
      // setCurrentScreen('Home');
      setIsLoading(false);
    }, 1500);
  }, []);

  const handleNavigation = (screen, params = {}) => {
    setCurrentScreen(screen);
    setScreenParams(params);
  };

  const handleLogin = (authenticatedUser) => {
    setUser(authenticatedUser);
    handleNavigation('Home');
  };

  const handleLogout = () => {
    setUser(null);
    handleNavigation('Auth');
  };

  const handleReportSubmit = (queueId, waitTime) => {
    // This function simulates updating the database
    const newReport = {
        userId: user.id,
        reported_wait: waitTime,
        timestamp: Date.now(),
    };

    // Create a deep copy to avoid direct state mutation
    const updatedQueues = JSON.parse(JSON.stringify(queues));
    
    // Add the new report to the beginning of the array
    updatedQueues[queueId].reports.unshift(newReport);
    
    setQueues(updatedQueues);
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' }}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={{ marginTop: 10, color: '#4A5568' }}>Loading Queue IQ...</Text>
      </View>
    );
  }

  // Simple router
  const renderScreen = () => {
    switch (currentScreen) {
      case 'Auth':
        return <AuthScreen onAuth={handleLogin} />;
      case 'Home':
        return <HomeScreen user={user} queues={queues} onNavigate={handleNavigation} onLogout={handleLogout} />;
      case 'QueueDetail':
        return <QueueDetailScreen {...screenParams} queues={queues} onNavigate={handleNavigation} onReportSubmit={handleReportSubmit} />;
      default:
        return <AuthScreen onAuth={handleLogin} />;
    }
  };

  return <View style={{ flex: 1 }}>{renderScreen()}</View>;
}

// --- STYLES ---

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContainer: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    margin: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
  },
  noResultsText: {
    textAlign: 'center',
    marginTop: 40,
    color: '#6B7280',
    fontSize: 16,
  },
  // Auth Screen
  authContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 24,
  },
  authHeader: {
    alignItems: 'center',
    marginBottom: 40,
  },
  authTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 16,
  },
  authSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center'
  },
  authForm: {
    width: '100%',
  },
  authFormTitle: {
      fontSize: 22,
      fontWeight: '600',
      color: '#1F2937',
      marginBottom: 20,
      textAlign: 'center'
  },
  input: {
    width: '100%',
    height: 50,
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  toggleAuth: {
    marginTop: 20,
  },
  toggleAuthText: {
    color: '#4F46E5',
    fontWeight: '600',
  },
  // Button
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    borderRadius: 12,
    width: '100%',
  },
  buttonDefault: {
    backgroundColor: '#4F46E5',
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#4F46E5',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonTextDefault: {
    color: '#FFF',
  },
  buttonTextOutline: {
    color: '#4F46E5',
  },
  // Card
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
  },
  cardCategory: {
      backgroundColor: '#EEF2FF',
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
  },
  cardCategoryText: {
      color: '#4338CA',
      fontWeight: '600',
      fontSize: 12,
  },
  cardBody: {
    marginBottom: 8,
  },
  cardInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardInfoText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#4A5568',
    flex: 1,
  },
  cardFooter: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'right',
    fontStyle: 'italic',
  },
  // Detail Screen
  detailHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  detailScrollContainer: {
      padding: 16,
  },
  detailCard: {
      backgroundColor: '#4F46E5',
      borderRadius: 16,
      padding: 24,
      alignItems: 'center',
      marginBottom: 24,
  },
  detailWaitTime: {
      fontSize: 64,
      fontWeight: 'bold',
      color: '#FFF',
  },
  detailWaitLabel: {
      fontSize: 16,
      color: '#C7D2FE',
      marginBottom: 16,
  },
  detailAddress: {
      fontSize: 16,
      color: '#FFF',
      fontWeight: '600',
  },
  detailCategory: {
      fontSize: 14,
      color: '#A5B4FC',
      marginTop: 4,
  },
  reportsSection: {
      marginTop: 24,
  },
  reportsTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#1F2937',
      marginBottom: 12,
  },
  reportItem: {
      backgroundColor: '#FFF',
      borderRadius: 12,
      padding: 16,
      marginBottom: 8,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#E5E7EB',
  },
  reportText: {
      fontSize: 14,
      color: '#4A5568',
      flex: 1,
  },
  reportTimestamp: {
      fontSize: 12,
      color: '#6B7280',
      marginLeft: 12,
  },
  noReportsText: {
      color: '#6B7280',
      textAlign: 'center',
      padding: 20,
  },
  // Modal
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#FFF',
    padding: 24,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    alignItems: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 24,
    textAlign: 'center',
  },
  modalInput: {
    width: '100%',
    height: 50,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center'
  },
});
