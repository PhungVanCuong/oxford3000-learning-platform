import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra sự cố hiển thị ngoài ý muốn.',
    };
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <View style={styles.card}>
            <Text style={styles.badge}>OXVOCAB SAFE RECOVERY</Text>
            <Text style={styles.title}>Ứng dụng vừa gặp lỗi tạm thời</Text>
            <Text style={styles.desc}>{this.state.errorMessage}</Text>
            <TouchableOpacity style={styles.btn} onPress={this.handleRetry} activeOpacity={0.85}>
              <Text style={styles.btnText}>Khôi phục giao diện</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#151e1d',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#1c2826',
    borderColor: '#2b3e3c',
    borderWidth: 1,
    borderRadius: 20,
    padding: 24,
  },
  badge: {
    color: '#fbbf24',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: {
    color: '#F1F5F9',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  desc: {
    color: '#8FA7A3',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 20,
  },
  btn: {
    backgroundColor: '#00b074',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
