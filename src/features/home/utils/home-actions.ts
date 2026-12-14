import { Alert } from 'react-native';

export function showFeatureNotice(feature: string) {
  Alert.alert(feature, 'Chức năng này hiện chỉ có giao diện và sẽ được kết nối sau.');
}
