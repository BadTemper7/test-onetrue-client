import { FiHome, FiPlusCircle, FiPackage, FiDollarSign, FiLayers, FiInfo, FiPhone, FiUser, FiSettings } from "react-icons/fi";
export const workspaceRoutes = [
 { path:"/",label:"Overview",group:"Workspace",icon:FiHome },
 { path:"/booking",label:"New booking",group:"Container operations",icon:FiPlusCircle,verified:true },
 { path:"/booking-history",label:"My containers",group:"Container operations",icon:FiPackage,verified:true },
 { path:"/rates",label:"Rates & payments",group:"Container operations",icon:FiDollarSign,verified:true },
 { path:"/profile",label:"My profile",group:"Account",icon:FiUser },
 { path:"/settings",label:"Settings",group:"Account",icon:FiSettings },
 { path:"/services",label:"Services",group:"Support",icon:FiLayers },
 { path:"/about",label:"About OneTrue",group:"Support",icon:FiInfo },
 { path:"/contact",label:"Contact support",group:"Support",icon:FiPhone },
];
export const clientPages = user => workspaceRoutes.filter(item => !item.verified || ["active","verified"].includes(user?.status));
