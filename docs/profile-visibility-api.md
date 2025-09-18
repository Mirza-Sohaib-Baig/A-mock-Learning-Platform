# Profile Visibility API Documentation

## Overview

The Profile Visibility API allows users to control which sections of their profile are visible to other users in the STELLAR LMS system. This provides privacy controls for sensitive information like employment history while allowing users to share professional information as needed.

## 🏗️ **Database Structure**

### **Profile Visibility Fields in `user_profile` table:**

- **`profile_information_visible`** - Controls LinkedIn, Website, Portfolio visibility (default: true)
- **`bio_visible`** - Controls bio section visibility (default: true)
- **`skills_interests_visible`** - Controls skills and interests visibility (default: true)
- **`learning_goals_visible`** - Controls learning goals visibility (default: true)
- **`employment_history_visible`** - Controls employment history visibility (default: false)

## 🚀 **API Endpoints**

### **Base URL:** `/profile`

All endpoints require authentication and appropriate role permissions.

---

## **Profile Visibility Settings**

### **Update Profile Visibility Settings**

```http
PUT /profile/visibility
```

**Description:** Update which sections of your profile are visible to other users.

**Authentication:** Required (JWT Token)

**Request Body:**

```json
{
  "profileInformationVisible": true,
  "bioVisible": true,
  "skillsInterestsVisible": true,
  "learningGoalsVisible": true,
  "employmentHistoryVisible": false
}
```

**Response:** `200 OK`

```json
{
  "id": "uuid",
  "bio": "A dedicated digital creator...",
  "linkedinUrl": "https://linkedin.com/in/username",
  "websiteUrl": "https://portfolio.com",
  "portfolioUrl": "https://portfolio.com",
  "phone": "(111) 1223-4567",
  "skillsAndInterests": ["Design System", "User-centered design"],
  "careerStage": "Interns",
  "profileInformationVisible": true,
  "bioVisible": true,
  "skillsInterestsVisible": true,
  "learningGoalsVisible": true,
  "employmentHistoryVisible": false,
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:35:00Z"
}
```

**Example Usage:**

```javascript
const updateVisibility = async (settings) => {
  const response = await fetch('/profile/visibility', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(settings),
  });

  return response.json();
};

// Hide employment history from other users
await updateVisibility({
  employmentHistoryVisible: false,
});
```

---

### **Get Another User's Public Profile**

```http
GET /profile/user/:userId
```

**Description:** Get another user's profile with visibility filtering applied. Only visible sections will be returned.

**Authentication:** Required (JWT Token)

**Parameters:**

- `userId` (string, required): Target user's UUID

**Response:** `200 OK`

```json
{
  "id": "uuid",
  "userId": "target-user-uuid",
  "bio": "A dedicated digital creator...",
  "linkedinUrl": "https://linkedin.com/in/username",
  "websiteUrl": null,
  "portfolioUrl": "https://portfolio.com",
  "phone": null,
  "skillsAndInterests": ["Design System", "User-centered design"],
  "careerStage": "Interns",
  "profileInformationVisible": true,
  "bioVisible": true,
  "skillsInterestsVisible": true,
  "learningGoalsVisible": false,
  "employmentHistoryVisible": false,
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:35:00Z"
}
```

**Note:** Fields will be `null` or empty arrays if the user has marked them as not visible.

---

### **Check Profile Section Visibility**

```http
GET /profile/visibility/:userId/:section
```

**Description:** Check if a specific section of another user's profile is visible to you.

**Authentication:** Required (JWT Token)

**Parameters:**

- `userId` (string, required): Target user's UUID
- `section` (string, required): Section to check visibility for
  - `profileInformation` - LinkedIn, Website, Portfolio, Phone
  - `bio` - User bio section
  - `skillsInterests` - Skills and interests
  - `learningGoals` - Learning goals
  - `employmentHistory` - Employment history

**Response:** `200 OK`

```json
{
  "section": "employmentHistory",
  "targetUserId": "target-user-uuid",
  "isVisible": false
}
```

**Example Usage:**

```javascript
const checkVisibility = async (userId, section) => {
  const response = await fetch(`/profile/visibility/${userId}/${section}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.json();
};

// Check if employment history is visible
const result = await checkVisibility('user-uuid', 'employmentHistory');
console.log(result.isVisible); // false
```

---

## **Visibility Rules**

### **Default Visibility Settings**

When a new user profile is created, the default visibility settings are:

- **Profile Information**: `true` (visible)
- **Bio**: `true` (visible)
- **Skills & Interests**: `true` (visible)
- **Learning Goals**: `true` (visible)
- **Employment History**: `false` (hidden for privacy)

### **Own Profile vs. Others**

- **Own Profile**: Users can always see their complete profile regardless of visibility settings
- **Other Users**: Can only see sections marked as visible by the profile owner

### **Section Filtering Logic**

When visibility is disabled for a section:

- **Profile Information**: `linkedinUrl`, `websiteUrl`, `portfolioUrl`, `phone` become `null`
- **Bio**: `bio` becomes `null`
- **Skills & Interests**: `skillsAndInterests` becomes empty array `[]`
- **Learning Goals**: Related endpoints return empty arrays
- **Employment History**: Related endpoints return empty arrays

---

## **Integration with Existing Profile APIs**

### **Updated Profile Response**

All existing profile endpoints now include visibility fields:

```json
{
  "id": "uuid",
  "userId": "user-uuid",
  "bio": "User bio...",
  "linkedinUrl": "https://linkedin.com/in/username",
  // ... other profile fields
  "profileInformationVisible": true,
  "bioVisible": true,
  "skillsInterestsVisible": true,
  "learningGoalsVisible": true,
  "employmentHistoryVisible": false
}
```

### **Filtered Data Access**

New service methods provide filtered access to profile sections:

- `getCareerObjectivesForUser(targetUserId, requestingUserId)`
- `getLearningGoalsForUser(targetUserId, requestingUserId)`
- `getEmploymentHistoryForUser(targetUserId, requestingUserId)`

---

## **Frontend Implementation Guide**

### **Account Settings Toggle Interface**

```javascript
const ProfileVisibilitySettings = () => {
  const [settings, setSettings] = useState({
    profileInformationVisible: true,
    bioVisible: true,
    skillsInterestsVisible: true,
    learningGoalsVisible: true,
    employmentHistoryVisible: false,
  });

  const updateSetting = async (field, value) => {
    const newSettings = { ...settings, [field]: value };
    setSettings(newSettings);

    await fetch('/profile/visibility', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(newSettings),
    });
  };

  return (
    <div className="profile-visibility-settings">
      <h3>Profile Visibility</h3>

      <div className="setting-item">
        <label>Profile Information</label>
        <Toggle
          checked={settings.profileInformationVisible}
          onChange={(value) =>
            updateSetting('profileInformationVisible', value)
          }
        />
        <small>LinkedIn, Website, Portfolio</small>
      </div>

      <div className="setting-item">
        <label>Bio</label>
        <Toggle
          checked={settings.bioVisible}
          onChange={(value) => updateSetting('bioVisible', value)}
        />
      </div>

      <div className="setting-item">
        <label>Skills & Interests</label>
        <Toggle
          checked={settings.skillsInterestsVisible}
          onChange={(value) => updateSetting('skillsInterestsVisible', value)}
        />
      </div>

      <div className="setting-item">
        <label>Learning Goals</label>
        <Toggle
          checked={settings.learningGoalsVisible}
          onChange={(value) => updateSetting('learningGoalsVisible', value)}
        />
      </div>

      <div className="setting-item">
        <label>Employment History</label>
        <Toggle
          checked={settings.employmentHistoryVisible}
          onChange={(value) => updateSetting('employmentHistoryVisible', value)}
        />
      </div>
    </div>
  );
};
```

### **Profile Display with Visibility**

```javascript
const UserProfile = ({ userId, isOwnProfile }) => {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      const endpoint = isOwnProfile ? '/profile' : `/profile/user/${userId}`;
      const response = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProfile(await response.json());
    };

    fetchProfile();
  }, [userId, isOwnProfile]);

  return (
    <div className="user-profile">
      {/* Always show basic info */}
      <div className="basic-info">
        <h2>
          {profile?.user?.firstName} {profile?.user?.lastName}
        </h2>
        <p>{profile?.careerStage}</p>
      </div>

      {/* Conditionally show sections based on visibility */}
      {(profile?.profileInformationVisible || isOwnProfile) && (
        <div className="profile-information">
          <h3>Profile Information</h3>
          {profile?.linkedinUrl && <a href={profile.linkedinUrl}>LinkedIn</a>}
          {profile?.websiteUrl && <a href={profile.websiteUrl}>Website</a>}
          {profile?.portfolioUrl && (
            <a href={profile.portfolioUrl}>Portfolio</a>
          )}
        </div>
      )}

      {(profile?.bioVisible || isOwnProfile) && profile?.bio && (
        <div className="bio">
          <h3>Bio</h3>
          <p>{profile.bio}</p>
        </div>
      )}

      {(profile?.skillsInterestsVisible || isOwnProfile) && (
        <div className="skills-interests">
          <h3>Skills & Interests</h3>
          {profile?.skillsAndInterests?.map((skill) => (
            <span key={skill} className="skill-tag">
              {skill}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
```

---

## **Error Responses**

### **400 Bad Request**

```json
{
  "statusCode": 400,
  "message": "Invalid section name",
  "error": "Bad Request"
}
```

### **401 Unauthorized**

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

### **404 Not Found**

```json
{
  "statusCode": 404,
  "message": "User profile not found",
  "error": "Not Found"
}
```

---

## **Best Practices**

### **Privacy by Design**

- Employment history is hidden by default for privacy
- Users must explicitly enable visibility for sensitive information
- Always respect user privacy preferences

### **Performance Considerations**

- Use `isProfileSectionVisible()` to check visibility before expensive operations
- Cache visibility settings when displaying multiple profiles
- Filter data at the service layer, not in the frontend

### **User Experience**

- Provide clear explanations of what each visibility setting controls
- Show preview of how profile appears to others
- Allow bulk privacy settings (e.g., "Make everything private")

---

## **Migration Notes**

### **Database Migration**

Run the migration to add visibility columns:

```bash
npm run migration:run
```

### **Existing Data**

- All existing profiles will have default visibility settings applied
- No data loss occurs during migration
- Users can update their settings after migration

---

## **Security Considerations**

- Visibility settings only affect data returned by APIs
- Sensitive data is filtered at the service layer
- Authentication is required for all visibility operations
- Users cannot override other users' privacy settings

---

This completes the Profile Visibility API implementation, providing comprehensive privacy controls while maintaining backward compatibility with existing profile functionality.
