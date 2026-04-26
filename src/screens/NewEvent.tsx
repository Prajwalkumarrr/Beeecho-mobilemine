// import React from 'react';
// import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
// import { createEvent } from '../api';

// export default function NewEvent({ navigation }: any) {
//   const [title, setTitle] = React.useState('');
//   const [startAt, setStartAt] = React.useState(new Date().toISOString());
//   const [endAt, setEndAt] = React.useState('');
//   const [location, setLocation] = React.useState('');

//   const submit = async () => {
//     try {
//       if (!title.trim()) return Alert.alert('Title is required');
//       const payload = {
//         title,
//         startAt,
//         endAt: endAt || undefined,
//         location: location || undefined,
//         status: 'scheduled' as const,
//       };
//       await createEvent(payload);
//       Alert.alert('Created');
//       navigation.goBack();
//     } catch (e: any) {
//       Alert.alert('Error', e?.message ?? 'Failed');
//     }
//   };

//   return (
//     <View style={{ flex:1, padding:16, gap:12 }}>
//       <Text style={{ fontSize:18, fontWeight:'600' }}>New Event</Text>

//       <Text>Title</Text>
//       <TextInput value={title} onChangeText={setTitle} placeholder="Kickoff" style={{ borderWidth:1, borderColor:'#ccc', padding:10, borderRadius:8 }} />

//       <Text>Start (ISO)</Text>
//       <TextInput value={startAt} onChangeText={setStartAt} style={{ borderWidth:1, borderColor:'#ccc', padding:10, borderRadius:8 }} />

//       <Text>End (ISO)</Text>
//       <TextInput value={endAt} onChangeText={setEndAt} style={{ borderWidth:1, borderColor:'#ccc', padding:10, borderRadius:8 }} placeholder="optional" />

//       <Text>Location</Text>
//       <TextInput value={location} onChangeText={setLocation} style={{ borderWidth:1, borderColor:'#ccc', padding:10, borderRadius:8 }} placeholder="Google Meet" />

//       <TouchableOpacity onPress={submit} style={{ backgroundColor:'#2563eb', padding:12, borderRadius:8, marginTop:12 }}>
//         <Text style={{ color:'#fff', textAlign:'center', fontWeight:'600' }}>Create</Text>
//       </TouchableOpacity>
//     </View>
//   );
// }
