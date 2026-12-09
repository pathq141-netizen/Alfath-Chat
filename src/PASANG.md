# Fitur Chat Grup — Alfath Chat

## 1. Jalankan SQL dulu (WAJIB sebelum deploy kode)
Supabase Dashboard -> SQL Editor -> New query -> tempel isi `supabase-grup.sql` -> Run.
Aman dijalankan ulang. Tidak menyentuh tabel `conversations` / `messages`.

## 2. Salin kode ke project
Salin folder `src/` dari zip ini ke project kamu (timpa kalau ditanya).

File BARU (semuanya di `src/features/groups/`):
- CreateGroupView.jsx   form buat grup: nama, deskripsi, tambah anggota via username
- GroupView.jsx         halaman chat grup
- GroupTopBar.jsx, GroupMessages.jsx, GroupMessageInputBar.jsx, GroupInfoSidebar.jsx
- apiGroups.js, useGroups.js, useGroupInfo.js, useGroupMessages.js,
  useSendGroupMessage.js, useGroupMutations.js, utils.js, constants.js

File LAMA yang diubah (6 file, perubahannya kecil):
- src/App.jsx                           + 2 route (/chat/new-group, /chat/group/:groupId)
- src/components/UserItem.jsx           + prop `to` dan `isGroup`
- src/features/sideBar/UserList.jsx     chat 1-1 dan grup digabung, urut aktivitas terbaru
- src/features/sideBar/UsersView.jsx    + tombol "Grup baru"
- src/features/sideBar/LeftSideBar.jsx  sidebar menutup juga saat halaman grup terbuka
- src/features/messageArea/MessageItem.jsx  + prop `senderName` (nama pengirim di grup)

## 3. Tes
1. Login, tekan "Grup baru" di sidebar.
2. Isi nama + deskripsi, tambah anggota lewat username, tekan "Buat grup".
3. Login dengan akun anggota di browser/HP lain: grup muncul di sidebar, pesan masuk realtime.
