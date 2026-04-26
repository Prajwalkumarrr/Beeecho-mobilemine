import React, { useState } from "react";
import { View, Text, TextInput, Button, Image, TouchableOpacity } from "react-native";
import * as ImagePicker from "expo-image-picker";

export default function BecomeHost({ token }: { token: string }) {
  const [fullName, setFullName] = useState("");
  const [document, setDocument] = useState<any>(null);
  const [selfie, setSelfie] = useState<any>(null);
  const [status, setStatus] = useState("");

  async function pickImage(setter: any) {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
    });
    if (!result.canceled) setter(result.assets[0]);
  }

  async function submitKyc() {
    const formData = new FormData();
    formData.append("fullName", fullName);
    formData.append("document", {
      uri: document.uri,
      type: "image/jpeg",
      name: "document.jpg",
    } as any);
    if (selfie) {
      formData.append("selfie", {
        uri: selfie.uri,
        type: "image/jpeg",
        name: "selfie.jpg",
      } as any);
    }

    const res = await fetch("https://api.beeechoo.com/kyc/submit", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
      body: formData,
    });

    if (res.ok) setStatus("submitted");
    else setStatus("failed");
  }

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontWeight: "700", fontSize: 20 }}>Become a Host</Text>

      <TextInput
        value={fullName}
        onChangeText={setFullName}
        placeholder="Full Name"
        style={{ marginTop: 10, padding: 10, borderWidth: 1, borderRadius: 8 }}
      />

      <TouchableOpacity onPress={() => pickImage(setDocument)} style={{ marginTop: 10 }}>
        <Text>Upload ID Document</Text>
        {document && <Image source={{ uri: document.uri }} style={{ width: 100, height: 100 }} />}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => pickImage(setSelfie)} style={{ marginTop: 10 }}>
        <Text>Upload Selfie</Text>
        {selfie && <Image source={{ uri: selfie.uri }} style={{ width: 100, height: 100 }} />}
      </TouchableOpacity>

      <Button title="Submit for Verification" onPress={submitKyc} />

      {status === "submitted" && (
        <Text style={{ color: "green", marginTop: 10 }}>
          KYC submitted! You’ll be notified once approved.
        </Text>
      )}
    </View>
  );
}
