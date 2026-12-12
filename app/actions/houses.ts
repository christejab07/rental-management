"use server";

import clientPromise from "@/lib/mongodb";
import { ObjectId, WithId, Document } from "mongodb";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "./auth";
import { House, SafeUser } from "@/types";
import { HouseData } from "@/types/house";

// Helper to check if user can modify data
function canModify(user: SafeUser | null): boolean {
  return !!user && (user.role === "super_admin" || user.role === "admin");
}

// Helper to convert MongoDB document to HouseData
function documentToHouseData(doc: WithId<Document>): HouseData {
  return {
    _id: doc._id.toString(),
    houseNumber: doc.houseNumber,
    monthlyRent: doc.monthlyRent,
    numberOfTenants: doc.numberOfTenants,
    paymentDeadlineDay: doc.paymentDeadlineDay,
    notificationEmail: doc.notificationEmail,
    tenantNotes: doc.tenantNotes,
    currentStatus: doc.currentStatus,
    paymentStatus: doc.paymentStatus,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

// Get current month in YYYY-MM-DD format (first day of month)
function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

// Add a new house
export async function addHouse(formData: FormData) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return { error: "You must be logged in" };
  }
  if (!canModify(currentUser)) {
    return { error: "You do not have permission to add houses" };
  }

  const houseNumber = formData.get("houseNumber") as string;
  const monthlyRent = parseFloat(formData.get("monthlyRent") as string);
  const paymentDeadlineDay = parseInt(
    formData.get("paymentDeadlineDay") as string,
  );
  const numberOfTenants = parseInt(formData.get("numberOfTenants") as string);
  const tenantNotes = formData.get("tenantNotes") as string;

  // Sanitize and validate inputs
  const sanitizedHouseNumber = houseNumber.trim().slice(0, 50).replace(/[<>]/g, '');
  const sanitizedTenantNotes = tenantNotes.trim().slice(0, 500).replace(/[<>]/g, '');

  if (!sanitizedHouseNumber) {
    return { error: "House number is required" };
  }

  if (!monthlyRent || monthlyRent <= 0) {
    return { error: "Monthly rent must be greater than 0" };
  }

  if (!paymentDeadlineDay || paymentDeadlineDay < 1 || paymentDeadlineDay > 31) {
    return { error: "Payment deadline day must be between 1 and 31" };
  }

  if (numberOfTenants && (numberOfTenants < 1 || numberOfTenants > 100)) {
    return { error: "Number of tenants must be between 1 and 100" };
  }

  const client = await clientPromise;
  const db = client.db("rental_system");

  // Check if house number already exists
  const existingHouse = await db
    .collection("houses")
    .findOne({ houseNumber: sanitizedHouseNumber, ownerId: new ObjectId(currentUser._id) });
  if (existingHouse) {
    return { error: "House number already exists" };
  }

  const currentMonth = getCurrentMonth();

  const newHouse: Omit<House, "_id"> = {
    ownerId: new ObjectId(currentUser._id),
    houseNumber: sanitizedHouseNumber,
    monthlyRent,
    paymentDeadlineDay,
    notificationEmail: currentUser.email,
    numberOfTenants: numberOfTenants || 1,
    tenantNotes: sanitizedTenantNotes,
    currentStatus: {
      month: currentMonth,
      totalPaid: 0,
      balanceRemaining: monthlyRent,
      isPaidInFull: false,
      lastPaymentDate: null,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await db.collection("houses").insertOne(newHouse);

  revalidatePath("/dashboard");
  revalidatePath("/houses");

  return { success: true };
}

// Get all houses with payment status (only current user's houses)
export async function getAllHouses(): Promise<{ houses: HouseData[] } | { error: string }> {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return { error: "You must be logged in" };
  }

  const client = await clientPromise;
  const db = client.db("rental_system");

  const currentMonth = getCurrentMonth();
  const now = new Date();
  const today = now.getDate();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // 1-12

  const docs = await db
    .collection("houses")
    .aggregate([
      {
        $match: {
          ownerId: new ObjectId(currentUser._id)
        }
      },
      {
        $addFields: {
          // Compute last day of current month
          lastDayOfMonth: {
            $dayOfMonth: {
              $subtract: [
                { $dateFromParts: { year: year, month: month + 1, day: 1 } },
                1000 * 60 * 60 * 24 // 1 day in ms
              ]
            }
          },
          // Effective deadline day (capped at month end)
          effectiveDeadlineDay: {
            $min: ["$paymentDeadlineDay", {
              $dayOfMonth: {
                $subtract: [
                  { $dateFromParts: { year: year, month: month + 1, day: 1 } },
                  1000 * 60 * 60 * 24
                ]
              }
            }]
          },
          paymentStatus: {
            $switch: {
              branches: [
                {
                  case: {
                    $and: [
                      { $eq: ["$currentStatus.month", currentMonth] },
                      { $eq: ["$currentStatus.isPaidInFull", true] },
                    ],
                  },
                  then: "PAID",
                },
                {
                  case: {
                    $and: [
                      { $eq: ["$currentStatus.month", currentMonth] },
                      { $gt: ["$currentStatus.totalPaid", 0] },
                      { $eq: ["$currentStatus.isPaidInFull", false] },
                    ],
                  },
                  then: "PARTIAL",
                },
                {
                  case: {
                    $and: [
                      { $eq: ["$currentStatus.month", currentMonth] },
                      { $eq: ["$currentStatus.totalPaid", 0] },
                      { $lt: ["$effectiveDeadlineDay", today] },
                    ],
                  },
                  then: "OVERDUE",
                },
              ],
              default: "UNPAID",
            },
          },
        },
      },
      {
        $project: {
          houseNumber: 1,
          monthlyRent: 1,
          numberOfTenants: 1,
          paymentDeadlineDay: 1,
          notificationEmail: 1,
          tenantNotes: 1,
          currentStatus: 1,
          paymentStatus: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
      { $sort: { houseNumber: 1 } },
    ])
    .toArray();

  // Convert to HouseData[]
  const houses: HouseData[] = docs.map((doc) =>
    documentToHouseData(doc as WithId<Document>),
  );

  return { houses };
}

// Get single house by ID (only if owned by current user)
export async function getHouseById(houseId: string): Promise<{ house: HouseData } | { error: string }> {
  const currentUser = await getCurrentUser();
  
  if (!currentUser) {
    return { error: 'You must be logged in' };
  }

  const client = await clientPromise;
  const db = client.db("rental_system");

  const doc = await db.collection("houses").findOne({
    _id: new ObjectId(houseId),
    ownerId: new ObjectId(currentUser._id)
  });

  if (!doc) {
    return { error: "House not found" };
  }

  const house: HouseData = documentToHouseData(doc as WithId<Document>);

  return { house };
}

// Update house (only if owned by current user)
export async function updateHouse(houseId: string, formData: FormData) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return { error: "You must be logged in" };
  }

  if (!canModify(currentUser)) {
    return { error: "You do not have permission to edit houses" };
  }

  const houseNumber = formData.get("houseNumber") as string;
  const monthlyRent = parseFloat(formData.get("monthlyRent") as string);
  const paymentDeadlineDay = parseInt(
    formData.get("paymentDeadlineDay") as string,
  );
  const numberOfTenants = parseInt(formData.get("numberOfTenants") as string);
  const tenantNotes = formData.get("tenantNotes") as string;

  // Sanitize and validate inputs
  const sanitizedHouseNumber = houseNumber.trim().slice(0, 50).replace(/[<>]/g, '');
  const sanitizedTenantNotes = tenantNotes.trim().slice(0, 500).replace(/[<>]/g, '');

  if (!sanitizedHouseNumber) {
    return { error: "House number is required" };
  }

  if (!monthlyRent || monthlyRent <= 0) {
    return { error: "Monthly rent must be greater than 0" };
  }

  if (!paymentDeadlineDay || paymentDeadlineDay < 1 || paymentDeadlineDay > 31) {
    return { error: "Payment deadline day must be between 1 and 31" };
  }

  if (numberOfTenants && (numberOfTenants < 1 || numberOfTenants > 100)) {
    return { error: "Number of tenants must be between 1 and 100" };
  }

  const client = await clientPromise;
  const db = client.db("rental_system");

    // Verify ownership before update
  const existingHouse = await db.collection('houses').findOne({ 
    _id: new ObjectId(houseId),
    ownerId: new ObjectId(currentUser._id)
  });
  
  if (!existingHouse) {
    return { error: 'House not found or you do not have permission to edit it' };
  }

  await db.collection("houses").updateOne(
    { _id: new ObjectId(houseId) },
    {
      $set: {
        houseNumber: sanitizedHouseNumber,
        monthlyRent,
        paymentDeadlineDay,
        numberOfTenants,
        tenantNotes: sanitizedTenantNotes,
        updatedAt: new Date(),
      },
    },
  );

  revalidatePath("/dashboard");
  revalidatePath("/houses");
  revalidatePath(`/houses/${houseId}`);

  return { success: true };
}

// Delete house (only if owned by current user)
export async function deleteHouse(houseId: string) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return { error: "You must be logged in" };
  }

  if (!canModify(currentUser)) {
    return { error: "You do not have permission to edit houses" };
  }

  const client = await clientPromise;
  const db = client.db("rental_system");

  // Verify ownership before delete
  const existingHouse = await db.collection('houses').findOne({ 
    _id: new ObjectId(houseId),
    ownerId: new ObjectId(currentUser._id)
  });
  
  if (!existingHouse) {
    return { error: 'House not found or you do not have permission to delete it' };
  }
  
  // Delete all payments for this house first
  await db.collection("payments").deleteMany({
    houseId: new ObjectId(houseId),
  });

  // Delete the house
  await db.collection("houses").deleteOne({
    _id: new ObjectId(houseId),
  });

  revalidatePath("/dashboard");
  revalidatePath("/houses");

  return { success: true };
}
